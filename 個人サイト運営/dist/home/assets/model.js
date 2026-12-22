"use strict";

(() => {
  const rad = Math.PI / 180;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const offscreen = new Set();
  const touchFirst = matchMedia("(hover: none) and (pointer: coarse)").matches;
  const visibleMobileViewers = new Map();
  let mobileFrame;
  let activeMobileViewer;
  let mobileLoad;
  const walkDirections = { w: [0, 1], a: [-1, 0], s: [0, -1], d: [1, 0] };

  const campusDirections = { ...walkDirections, descend: [0, 0, -1], ascend: [0, 0, 1] };
  const panKeys = { Shift: "descend", " ": "ascend", ArrowUp: "w", ArrowLeft: "a", ArrowDown: "s", ArrowRight: "d" };

  function queueMobileViewer() {
    if (mobileFrame || activeMobileViewer || document.hidden) return;
    mobileFrame = requestAnimationFrame(() => {
      mobileFrame = undefined;
      if (activeMobileViewer || document.hidden) return;
      const center = window.innerHeight / 2;
      let nearest = null;
      let distance = Infinity;
      for (const [element, show] of visibleMobileViewers) {
        const rect = element.getBoundingClientRect();
        if (rect.bottom <= 0 || rect.top >= window.innerHeight) continue;
        const offset = Math.abs((rect.top + rect.bottom) / 2 - center);
        if (offset >= distance) continue;
        distance = offset;
        nearest = show;
      }
      nearest?.();
    });
  }

  if (touchFirst) document.addEventListener("visibilitychange", queueMobileViewer);

  function inWalkRect(x, z, [left, near, right, far]) {
    return left <= x && x <= right && near <= z && z <= far;
  }

  async function fetchModel(url, signal, cache = "default") {
    const response = await fetch(url, { signal, cache });
    if (!response.ok) throw new Error(`Model request failed (${response.status})`);
    return response;
  }

  function isGlb(buffer) {
    if (buffer.byteLength < 12) return false;
    const header = new DataView(buffer);
    return header.getUint32(0, true) === 0x46546c67 &&
      header.getUint32(4, true) === 2 && header.getUint32(8, true) === buffer.byteLength;
  }

  async function modelBuffer({ src, transfer }, signal) {
    if (transfer && typeof DecompressionStream === "function") {
      try {
        const response = await fetchModel(transfer, signal);
        // Static hosts may serve the gzip file directly or decode it at the HTTP layer.
        let packed = await response.arrayBuffer();
        const header = new Uint8Array(packed, 0, Math.min(packed.byteLength, 2));
        if (header[0] === 31 && header[1] === 139) {
          const stream = new Blob([packed]).stream().pipeThrough(new DecompressionStream("gzip"));
          packed = await new Response(stream).arrayBuffer();
        }
        if (isGlb(packed)) return packed;
      } catch (error) {
        if (signal.aborted) throw error;
      }
    }
    try {
      const buffer = await (await fetchModel(src, signal)).arrayBuffer();
      if (isGlb(buffer)) return buffer;
    } catch (error) {
      if (signal.aborted) throw error;
    }
    // A partially cached response can contain the GLB header without its complete binary chunk.
    const buffer = await (await fetchModel(src, signal, "reload")).arrayBuffer();
    if (!isGlb(buffer)) throw new Error("Incomplete GLB response");
    return buffer;
  }

  const gridSize = 264;

  async function loadClearance(url, signal) {
    if (!url) return;
    try {
      const data = await (await fetchModel(url, signal)).arrayBuffer();
      if (data.byteLength === gridSize * gridSize) return new Int8Array(data);
    } catch (error) {
      if (signal.aborted) throw error;
      // The viewer can still fly above the tallest building without the local height grid.
    }
  }

  async function loadModel(exhibit, signal, mobile) {
    const asset = mobile ? { src: exhibit.dataset.mobileSrc } : exhibit.dataset;
    const [three, buffer, clearance] = await Promise.all([
      import(exhibit.dataset.module),
      modelBuffer(asset, signal),
      loadClearance(exhibit.dataset.clearance, signal),
    ]);
    if (signal.aborted) throw signal.reason;
    const loader = new three.GLTFLoader();
    const url = new URL(asset.src, location.href);
    const model = await loader.parseAsync(buffer, new URL(".", url).href);
    if (signal.aborted) {
      disposeModel(model.scene);
      throw signal.reason;
    }
    try {
      await addBakedLightmaps(model);
      return { three, object: model.scene, clearance };
    } catch (error) {
      disposeModel(model.scene);
      throw error;
    }
  }

  async function loadMobileModel(exhibit, signal) {
    // Finish releasing a previous decode before a second mobile model starts.
    const previous = mobileLoad;
    const current = (async () => {
      if (previous) await previous.catch(() => {});
      if (signal.aborted) throw signal.reason;
      return loadModel(exhibit, signal, true);
    })();
    mobileLoad = current;
    try {
      return await current;
    } finally {
      if (mobileLoad === current) mobileLoad = undefined;
    }
  }

  async function addBakedLightmaps({ scene, parser }) {
    const receivers = new Set();
    scene.traverse(node => {
      if (!node.isMesh) return;
      const materials = Array.isArray(node.material) ? node.material : [node.material];
      for (const material of materials) {
        if (material?.isMeshStandardMaterial &&
            Number.isInteger(material.userData.portfolioDiffuseMap ??
              material.userData.portfolioLightMap)) receivers.add(material);
      }
    });
    await Promise.all([...receivers].map(async material => {
      const diffuseMap = material.userData.portfolioDiffuseMap;
      const source = await parser.getDependency("texture", diffuseMap ?? material.userData.portfolioLightMap);
      const texture = source.clone();
      texture.channel = material.userData.portfolioDiffuseChannel ?? material.aoMap?.channel ?? 0;
      material.lightMap = texture;
      const walkOnly = material.userData.portfolioDiffuseWalkOnly === true;
      material.lightMapIntensity = material.userData.portfolioDiffuseStrength ?? (diffuseMap === undefined ? 2.6 : 2.1);
      if (diffuseMap !== undefined) {
        material.userData.diffuseWeight = { value: walkOnly ? 0 : 1 };
        material.onBeforeCompile = applyBakedDiffuse;
      }
    }));
  }

  function applyBakedDiffuse(shader) {
    // These receivers already include the sun, window sky, room bounce and fixture light.
    // Preserve real-time specular reflections, normal maps and the original surface color.
    shader.uniforms.portfolioDiffuseWeight = this.userData.diffuseWeight;
    shader.uniforms.portfolioFloorDiffuse = { value: this.userData.portfolioDiffuseWalkOnly === true ? 1 : 0 };
    shader.fragmentShader = "uniform float portfolioDiffuseWeight;\nuniform float portfolioFloorDiffuse;\n" +
      shader.fragmentShader.replace("#include <lights_fragment_maps>", `
        #ifdef USE_LIGHTMAP
          #undef USE_LIGHTMAP
          #include <lights_fragment_maps>
          #define USE_LIGHTMAP
        #else
          #include <lights_fragment_maps>
        #endif
      `).replace(
      "vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;",
      `#ifdef USE_LIGHTMAP
        float upward = smoothstep(0.35, 0.84, inverseTransformDirection(normal, viewMatrix).y);
        float bakedWeight = portfolioDiffuseWeight * mix(1.0, upward, portfolioFloorDiffuse);
        vec3 bakedDiffuse = texture2D(lightMap, vLightMapUv).rgb * lightMapIntensity
          * diffuseColor.rgb * (1.0 - metalnessFactor);
        totalDiffuse = mix(totalDiffuse, bakedDiffuse, bakedWeight);
      #endif
      vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;`);
  }

  function improveMobileTextureSampling(object, renderer) {
    const anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    if (anisotropy < 2) return;

    object.traverse(node => {
      if (!node.isMesh) return;
      const materials = Array.isArray(node.material) ? node.material : [node.material];
      for (const material of materials) {
        for (const texture of [material?.map, material?.normalMap, material?.lightMap]) {
          if (texture?.generateMipmaps) texture.anisotropy = Math.max(texture.anisotropy, anisotropy);
        }
      }
    });
  }

  function disposeModel(object) {
    const geometries = new Set();
    const materials = new Set();
    const textures = new Set();
    const images = new Set();
    object?.traverse(node => {
      if (node.isInstancedMesh) node.dispose();
      if (node.geometry) geometries.add(node.geometry);
      const assigned = Array.isArray(node.material) ? node.material : [node.material];
      for (const material of assigned) if (material) materials.add(material);
    });
    for (const geometry of geometries) geometry.dispose();
    for (const material of materials) {
      for (const value of Object.values(material)) if (value?.isTexture) textures.add(value);
      material.dispose();
    }
    for (const texture of textures) {
      if (texture.image?.close) images.add(texture.image);
      texture.dispose();
    }
    for (const bitmap of images) bitmap.close();
  }

  function coverFraming(object, center, radius, key, floor) {
    const direction = key.position.clone().sub(key.target.position).normalize();
    const vertex = center.clone();
    const lightDepth = key.position.clone().sub(center).dot(direction);
    let shadowRadius = 0;
    let shadowDepth = lightDepth + radius;
    object.updateWorldMatrix(true, true);
    object.traverse(node => {
      if (!node.isMesh || !node.castShadow) return;
      const positions = node.geometry.attributes.position;
      for (let index = 0; index < positions.count; index++) {
        vertex.fromBufferAttribute(positions, index).applyMatrix4(node.matrixWorld);
        vertex.addScaledVector(direction, (floor - vertex.y) / direction.y).sub(center);
        shadowRadius = Math.max(shadowRadius, vertex.x * vertex.x + vertex.z * vertex.z);
        shadowDepth = Math.max(shadowDepth, lightDepth - vertex.dot(direction));
      }
    });
    return {
      floor: floor - center.y,
      shadowRadius: Math.sqrt(shadowRadius) + radius * .025,
      shadowFar: shadowDepth + radius * .08,
    };
  }

  function coverShadowSpace(framing, phi, vertical, distance, height) {
    // The shadow ring's nearest and farthest edges bound its screen height
    // at every azimuth. Reserve the overflow in pixels below the base frame.
    const depth = distance - Math.cos(phi) * framing.floor;
    const forward = Math.sin(phi) * framing.shadowRadius;
    const down = -Math.sin(phi) * framing.floor;
    const tilt = Math.cos(phi) * framing.shadowRadius;
    const lowest = Math.max((down + tilt) / (depth - forward),
      (down - tilt) / (depth + forward));
    return Math.max(0, Math.ceil((lowest / Math.tan(vertical) - 1) * height / 2 + 8));
  }

  function campusGlass(shader) {
    // Blend the view through each pane with a sky reflection that strengthens at grazing angles.
    shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>", `
      vec3 view = normalize(vViewPosition);
      float edge = pow(1.0 - clamp(abs(dot(normal, view)), 0.0, 1.0), 4.0);
      vec3 ray = inverseTransformDirection(reflect(-view, normal), viewMatrix);
      vec3 horizon = mix(vec3(.085,.107,.091), vec3(.48,.59,.68), smoothstep(-.15,.16,ray.y));
      vec3 sky = mix(horizon, vec3(.18,.34,.57), smoothstep(.12,.9,ray.y));
      outgoingLight = mix(outgoingLight * .44, sky, .21 + .7 * edge);
      diffuseColor.a = mix(diffuseColor.a, .82, edge);
      #include <opaque_fragment>
    `);
  }

  function campusLeaves(shader) {
    // The vertex normals describe the canopy, so both sides of a leaf share its lighting.
    shader.fragmentShader = shader.fragmentShader.replace("#include <normal_fragment_begin>", `
      #include <normal_fragment_begin>
      if (!gl_FrontFacing) normal = -normal;
    `);
  }

  function campusSurfaces(shader) {
    // World coordinates keep the surface detail continuous across the tiled terrain meshes.
    shader.fragmentShader = `
      float campusHash(vec2 p) {
        vec3 h = fract(p.xyx * vec3(.1031,.1030,.0973));
        h += dot(h, h.yzx + 33.33);
        return fract((h.x + h.y) * h.z) - .5;
      }
      float campusNoise(vec2 p) {
        vec2 cell = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(campusHash(cell), campusHash(cell + vec2(1,0)), f.x),
                   mix(campusHash(cell + vec2(0,1)), campusHash(cell + vec2(1,1)), f.x), f.y);
      }
    ` + shader.fragmentShader;
    // Use metre-scale joints and fine aggregate on upright surfaces, fading below a pixel.
    shader.fragmentShader = shader.fragmentShader.replace("#include <color_fragment>", `
      #include <color_fragment>
      vec3 site = cameraPosition - (vec4(vViewPosition, 0.0) * viewMatrix).xyz;
      vec3 dx = dFdx(site), dy = dFdy(site);
      vec3 face = normalize(cross(dx, dy));
      vec2 wall = vec2(abs(face.x) > abs(face.z) ? site.z : site.x, site.y);
      float footprint = max(length(dx), length(dy));
      // Blend grass and aggregate at three scales. Fade subpixel patterns while zooming out.
      vec3 base = diffuseColor.rgb;
      bool grass = base.g > base.r * 1.13 && base.g > base.b * 1.48;
      bool paving = abs(base.r - base.g) < .12 || (base.r > .24 && base.g < .12);
      if (abs(face.y) > .78 && footprint < 2.4 && (grass || paving)) {
        vec2 p = site.xz;
        float mottle = campusNoise(p * .48);
        float grit = campusNoise(p * 5.6) * (1.0 - smoothstep(.09,.32,footprint));
        float fleck = campusNoise(p * 26.) * (1.0 - smoothstep(.024,.087,footprint));
        float amount = 1.0 - smoothstep(.36,2.4,footprint);
        if (grass) {
          diffuseColor.rgb *= 1.0 + amount * (vec3(.43,.32,.10) * mottle + .36 * grit + .69 * fleck);
        } else {
          float variation = .084 * mottle + .177 * grit + .39 * fleck;
          if (footprint < .16 && (abs(base.r - .38) < .003 && abs(base.g - .374) < .003 ||
              abs(base.r - .325) < .003 && abs(base.g - .088) < .003)) {
            vec2 tile = p / (base.g < .12 ? vec2(.32,.16) : vec2(.6));
            if (base.g < .12) tile.x += .5 * mod(floor(tile.y), 2.);
            vec2 gap = abs(fract(tile + .5) - .5);
            variation += (.085 * campusHash(floor(tile)) - .24 * (1. - smoothstep(.0, .026 + footprint, min(gap.x, gap.y)))) * (1. - smoothstep(.04,.15,footprint));
          }
          diffuseColor.rgb *= 1.0 + amount * variation;
        }
      }
      float weight = (1.0 - smoothstep(.06, .34, abs(face.y))) * (1.0 - smoothstep(.14, .38, footprint));
      if (weight > .0) {
        vec2 cell = vec2(.60, .30);
        vec2 seams = abs(fract(wall / cell + .5) - .5) * cell;
        float joint = 1.0 - smoothstep(.0, .008 + footprint, min(seams.x, seams.y));
        float grain = campusHash(floor(wall * 65.0));
        float finish = .20 * grain * (1.0 - smoothstep(.01,.05,footprint));
        diffuseColor.rgb *= 1.0 + weight * (finish - .35 * joint * .016 / (.016 + footprint));
      }
    `);
  }

  function prepareScene({ three, object, clearance }, renderer, eye, lowDemand, turntable, mobile, campus) {
    const mobileCover = mobile && turntable;
    const roof = object.children.find(part => part.userData.portfolioArea === "roof");
    const ceiling = object.children.find(part => part.userData.portfolioArea === "ceiling");
    const parking = object.children.find(part => part.userData.portfolioArea === "parking");
    const walkContext = object.children.find(part => part.userData.portfolioArea === "walkContext");
    const fixtures = object.children.find(part => part.userData.portfolioArea === "lighting");
    const indoorLights = object.children.find(part => part.userData.portfolioArea === "indoorLights");
    const windowLights = object.children.find(part => part.userData.portfolioArea === "daylightWindows");
    const windowLitRoom = Boolean(ceiling && eye);
    const daylight = eye?.daylight;
    const building = object.children.filter(part => part !== parking && part !== ceiling &&
      part !== fixtures && part !== indoorLights && part !== windowLights && part !== walkContext);
    if (lowDemand) indoorLights?.traverse(part => {
      if (part.userData.portfolioLightAccent) part.visible = false;
    });
    const bounds = new three.Box3();
    for (const part of building) bounds.expandByObject(part);
    const parkingBounds = parking ? new three.Box3().setFromObject(parking) : null;
    const buildingSphere = bounds.getBoundingSphere(new three.Sphere());
    const parkingSphere = parkingBounds?.getBoundingSphere(new three.Sphere());
    const interiorBounds = eye?.cutawayBounds
      ? new three.Box3(...eye.cutawayBounds.map(point => new three.Vector3(...point)))
      : null;
    const interiorSphere = interiorBounds?.getBoundingSphere(new three.Sphere());
    let { center, radius } = buildingSphere;
    if (!Number.isFinite(radius) || radius <= 0) throw new Error("Model has no visible geometry");

    // Move the orbit pivot, leaving the light and its cached shadow fixed in world space.
    const campusTarget = campus ? center.clone() : null;
    let flight;

    function minimumHeight() {
      if (!clearance) return bounds.max.y + 3;
      // Half-metre heights sampled at the centres of 5 m cells in both campus models.
      const cell = offset => Math.max(0, Math.min(gridSize - 1.001, offset / 5 - .5));
      const x = cell(campusTarget.x + 320);
      const z = cell(campusTarget.z + 955);
      const index = Math.floor(z) * gridSize + Math.floor(x);
      const row = i => clearance[i] + (clearance[i + 1] - clearance[i]) * (x % 1);
      return 3 + (row(index) * (1 - z % 1) + row(index + gridSize) * (z % 1)) / 2;
    }

    function flyLow() {
      // Start above the central road, looking towards the library and main gate.
      campusTarget.set(495, center.y, -107);
      flight = { height: Math.max(minimumHeight(), 19), lens: .6 };
    }

    function resetPan() {
      flight = undefined;
      campusTarget?.copy(center);
    }

    function pan(strafe, forward, vertical, theta, zoom, elapsed) {
      if (vertical && !flight) {
        // Approach the selected point from the orbit, then fly vertically over it.
        const height = camera.position.y;
        flight = { height, approach: true, lens: 1 / zoom };
      }
      const length = Math.hypot(strafe, forward);
      const speed = flight
        ? Math.min(radius, Math.max(12, flight.height - minimumHeight() + 8) / (flight.lens * zoom))
        : radius * .9 / zoom;
      const step = speed * elapsed / (length || 1);
      const sin = Math.sin(theta);
      const cos = Math.cos(theta);
      campusTarget.x += (cos * strafe - sin * forward) * step;
      campusTarget.z -= (sin * strafe + cos * forward) * step;
      campusTarget.clamp(bounds.min, bounds.max);
      if (flight) {
        const floor = minimumHeight();
        const climb = Math.max(10, (flight.height - floor) * 1.6);
        flight.height = Math.max(floor, Math.min(radius * 8, flight.height + vertical * climb * elapsed));
        if (flight.height <= 45) flight.approach = false;
      }
    }

    const scene = new three.Scene();
    const sky = new three.HemisphereLight(0xeaf2ff, 0xb9ac97, .48);
    scene.add(object, sky);

    const key = new three.DirectionalLight(0xfff4e6, 2.5);
    key.castShadow = true;
    const shadowCamera = key.shadow.camera;
    const shadowSize = lowDemand ? 1024 : 2048;
    key.shadow.mapSize.set(shadowSize, shadowSize);
    // The campus spans over a kilometre. Account for the wider texels of the mobile map.
    key.shadow.bias = campus ? (lowDemand ? -.00105 : -.00048) : -.00009;
    scene.add(key, key.target);

    const fill = new three.DirectionalLight(0xe6efff, .32);
    scene.add(fill, fill.target);
    const floorWeights = new Set();
    const windowSpot = windowLights?.children.find(light => light.isSpotLight);
    const wetRoomLights = (windowSpot ? eye?.wetRooms ?? [] : []).map(room => {
      const lamp = windowSpot.clone();
      lamp.color.setHex(room.color);
      lamp.intensity = room.intensity;
      lamp.distance = 4.4;
      lamp.angle = .83;
      lamp.penumbra = .62;
      lamp.decay = 2;
      lamp.position.fromArray(room.position);
      lamp.target.position.fromArray(room.target);
      lamp.castShadow = true;
      const shadowResolution = lowDemand ? 512 : 768;
      lamp.shadow.mapSize.set(shadowResolution, shadowResolution);
      lamp.shadow.normalBias = lowDemand ? .016 : .012;
      lamp.shadow.bias = -.00055;
      lamp.shadow.radius = lowDemand ? 2 : 3;
      lamp.visible = false;
      scene.add(lamp, lamp.target);
      return { ...room, lamp };
    });
    let wetRoom = null;
    let roomLightBaseline;

    function lightWetRoom(position) {
      if (!wetRoomLights.length) return;
      let nearest = null;
      let distance = .34;
      if (position) {
        for (const room of wetRoomLights) {
          const [left, front, right, back] = room.bounds;
          const [x, , z] = position;
          const gap = Math.hypot(Math.max(left - x, x - right, 0),
                                Math.max(front - z, z - back, 0));
          if (gap < distance) {
            nearest = room;
            distance = gap;
          }
        }
      }

      if (wetRoom !== nearest) {
        if (wetRoom) wetRoom.lamp.visible = false;
        if (nearest) nearest.lamp.visible = true;
        wetRoom = nearest;
        renderer.shadowMap.needsUpdate = true;
      }
      const strength = nearest ? 1 - distance / .34 : 0;
      if (nearest) nearest.lamp.intensity = nearest.intensity * strength;
      key.intensity = roomLightBaseline.key * (1 - .33 * strength);
      sky.intensity = roomLightBaseline.sky * (1 - .23 * strength);
      fill.intensity = roomLightBaseline.fill * (1 - .18 * strength);
      scene.environmentIntensity = roomLightBaseline.environment * (1 - .16 * strength);
      for (const weight of floorWeights) weight.value = roomLightBaseline.floor * (1 - .26 * strength);
    }

    const ground = new three.Mesh(new three.PlaneGeometry(1, 1), new three.ShadowMaterial({ opacity: .16 }));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    object.traverse(node => {
      if (!node.isMesh) return;
      const materials = Array.isArray(node.material) ? node.material : [node.material];
      for (const material of materials) {
        if (campus && material?.name === "CampusLeaves") {
          material.onBeforeCompile = campusLeaves;
        }
        // Flat-shaded campus meshes omit normals. Use up for the shadow bias only.
        if (campus && material && !node.geometry.attributes.normal) {
          material.defaultAttributeValues = { normal: [0, 1, 0] };
          if (material.name === "CampusGlass") {
            material.onBeforeCompile = campusGlass;
            material.forceSinglePass = true;
          } else if (material.name === "Buildings" || material.name === "CampusPaving" || material.name === "Terrain") {
            material.onBeforeCompile = campusSurfaces;
          }
        }
        if (material?.userData.portfolioDiffuseWalkOnly && material.userData.diffuseWeight) {
          floorWeights.add(material.userData.diffuseWeight);
        }
      }
      node.castShadow = materials.some(material => material && !(material.transmission > .3 ||
        material.transparent));
      node.receiveShadow = node.castShadow;
    });
    scene.add(ground);

    renderer.toneMapping = three.NeutralToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = three.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    // Outdoor daylight needs no indoor reflection probe.
    let reflections;
    if (!campus) {
      const lightRoom = new three.RoomEnvironment();
      const reflectionMaterial = lightRoom.children.find(part => part.material?.emissiveIntensity > 1)?.material;
      if (daylight && reflectionMaterial) {
        // A broad opening produces a readable highlight on brushed metal and glazing.
        const windowMaterial = reflectionMaterial.clone();
        windowMaterial.emissive.set(0xe4edff);
        windowMaterial.emissiveIntensity = 4;
        const lightCard = new three.Mesh(
          new three.PlaneGeometry(daylight.reflectionWidth, 2.1),
          windowMaterial,
        );
        lightCard.position.set(daylight.sun[0] * 3, 4.75, daylight.sun[2] * 3.5);
        lightCard.lookAt(0, 1, 0);
        lightRoom.add(lightCard);
      }
      const filter = new three.PMREMGenerator(renderer);
      try {
        reflections = filter.fromScene(lightRoom, .035, .1, 100, { size: lowDemand ? 128 : 256 });
        scene.environment = reflections.texture;
      } catch {
        renderer.setRenderTarget(null);
      } finally {
        filter.dispose();
        lightRoom.dispose();
      }
    }
    const camera = new three.PerspectiveCamera(34, 1, radius * .025, radius * 30);
    const eyeDirection = new three.Vector3();
    let standing = false;
    let frameWidth;
    let frameHeight;
    let movingFrame;
    let expandedFrame;
    let distance;
    let framing;
    let cover;

    function selectView(view) {
      standing = view === "inside";
      const parked = view === "parking";
      const cutaway = view === "interior";
      if (parking) parking.visible = parked;
      if (walkContext) walkContext.visible = standing;
      if (ceiling) ceiling.visible = standing;
      if (fixtures) fixtures.visible = !lowDemand && (standing || cutaway);
      for (const part of building) part.visible = !parked && !(part === roof && cutaway);
      const activeBounds = parked ? parkingBounds : bounds;
      ({ center, radius } = parked ? parkingSphere : cutaway && interiorSphere ? interiorSphere : buildingSphere);
      const interiorLight = standing || cutaway || windowLitRoom;
      const directedDaylight = standing && daylight;
      if (windowLights) windowLights.visible = Boolean(directedDaylight);
      for (const weight of floorWeights) weight.value = directedDaylight ? .75 : 0;
      if (indoorLights) indoorLights.visible = interiorLight;
      key.intensity = windowLitRoom ? 2.18 : interiorLight ? 1.68 : parked ? 2.75 : 2.5;
      key.shadow.intensity = interiorLight ? .86 : .84;
      key.shadow.radius = interiorLight ? (lowDemand ? 2 : 4) : 3;
      sky.intensity = interiorLight ? .30 : .47;
      fill.intensity = windowLitRoom ? .12 : interiorLight ? .18 : .31;
      scene.environmentIntensity = parked ? 1.28 : interiorLight ? .48 : .77;
      scene.environmentRotation.y = parked ? -.35 : .2;
      renderer.toneMappingExposure = interiorBounds
        ? (standing ? (walkContext ? .73 : .79) : .86)
        : standing ? 1.02 : .94;
      if (campus) {
        // Low afternoon sun, cool skylight and a little reflected light from the ground.
        key.color.setHex(0xffefd9);
        key.intensity = 3.65;
        key.shadow.intensity = .9;
        key.shadow.radius = lowDemand ? .9 : 1.4;
        sky.color.setHex(0xc7dfff);
        sky.groundColor.setHex(0xd0b997);
        sky.intensity = 1.68;
        fill.color.setHex(0xc2d9ff);
        fill.intensity = .32;
        renderer.toneMappingExposure = 1.17;
      }
      if (directedDaylight) {
        key.intensity = daylight.intensity;
        key.shadow.intensity = .91;
        sky.intensity = daylight.ambient;
        fill.intensity = .07;
        scene.environmentIntensity = .56;
        renderer.toneMappingExposure = daylight.exposure;
      }
      roomLightBaseline = {
        key: key.intensity,
        sky: sky.intensity,
        fill: fill.intensity,
        environment: scene.environmentIntensity,
        floor: directedDaylight ? .75 : 0,
      };
      lightWetRoom(null);
      scene.background = standing && walkContext ? new three.Color(0xe5eaeb) : null;
      if (!turntable && interiorLight && eye) {
        // Direct daylight follows the front glazing in the café and the side window in the room.
        key.target.position.copy(center);
        const sunlight = directedDaylight ? daylight.sun
          : roof ? [.542, .643, .542] : [.779, .539, .32];
        key.position.fromArray(sunlight).setLength(radius * 3).add(center);
        fill.target.position.copy(center);
        fill.position.fromArray(eye.light).addScaledVector(
          new three.Vector3(roof ? 1 : -.8, .24, -1), radius);
      } else {
        // Steeper daylight keeps the cover's ground shadow compact.
        const direction = campus ? [-.93, .72, .48] : turntable ? [-.15, 1, .18] : [-3.5, 5.5, 4.25];
        key.position.fromArray(direction).setLength(radius * 3).add(center);
        key.target.position.copy(center);
        fill.position.set(3, 2, -4).multiplyScalar(radius).add(center);
        fill.target.position.copy(center);
      }
      const groundY = activeBounds.min.y - radius * .002;
      framing = turntable ? coverFraming(object, center, radius, key, groundY) : null;
      const margin = radius * 1.04;
      Object.assign(shadowCamera, {
        left: -margin, right: margin, top: margin, bottom: -margin, near: radius * 1.65,
        far: Math.max(radius * 4.3, framing?.shadowFar ?? 0),
      });
      shadowCamera.updateProjectionMatrix();
      key.shadow.normalBias = radius * (standing ? .00038 : .00085);
      ground.scale.setScalar(radius * 9);
      ground.position.set(center.x, groundY, center.z);
      camera.fov = standing ? 55 : 34;
      camera.near = standing ? .045 : radius * .025;
      camera.far = radius * (standing ? 5 : 30);
      frameWidth = undefined;
      renderer.shadowMap.needsUpdate = true;
    }

    const views = [];
    if (roof || parking) {
      views.push("building");
      if (roof) views.push("interior");
      if (eye) views.push("inside");
      if (parking) views.push("parking");
    } else if (eye) {
      views.push("overview", "inside");
    }
    selectView(views[0]);

    function draw(width, height, theta, phi, zoom, walkPosition, fullscreen, moving) {
      if (!width || !height) return;
      if (width !== frameWidth || height !== frameHeight ||
          (mobile && (moving !== movingFrame || fullscreen !== expandedFrame))) {
        frameWidth = width;
        frameHeight = height;
        movingFrame = moving;
        expandedFrame = fullscreen;
        camera.aspect = width / height;
        const vertical = camera.fov * rad / 2;
        const horizontal = Math.atan(Math.tan(vertical) * camera.aspect);
        distance = radius * .94 / Math.sin(Math.min(vertical, horizontal));
        let extra = 0;
        if (framing) {
          cover ??= renderer.domElement.closest(".portfolio-cover");
          extra = coverShadowSpace(framing, phi, vertical, distance / zoom, height);
          cover?.style.setProperty("--cover-shadow-space", `${extra}px`);
          // Extend the render below the original frame with the same lens.
          camera.setViewOffset(width, height, 0, 0, width, height + extra);
        } else {
          camera.updateProjectionMatrix();
        }
        let pixelLimit = lowDemand ? 550000 : fullscreen ? 1600000 : 900000;
        let ratioLimit = lowDemand ? 1.2 : 1.65;
        if (mobile) {
          // A bounded buffer while moving keeps dragging smooth. Inspect details at a higher resolution at rest.
          pixelLimit = moving ? 550000 : fullscreen ? 1450000 : 1150000;
          ratioLimit = moving ? 1.25 : 2.2;
          // The small cover can afford sharper edges while it rotates.
          if (mobileCover) {
            pixelLimit = 900000;
            ratioLimit = 2.35;
          }
          renderer.transmissionResolutionScale = moving ? .66 : .82;
        }
        const pixelRatio = Math.min(devicePixelRatio || 1, ratioLimit,
          Math.sqrt(pixelLimit / (width * (height + extra))));
        renderer.setPixelRatio(pixelRatio);
        renderer.setSize(width, height + extra, false);
      }
      if (campus) renderer.domElement.classList.toggle("is-low", Boolean(flight && flight.height < 100));
      if (flight) {
        // Blend out the orbit radius above the roofs. Below them the camera turns in place.
        const t = flight.approach ? Math.min(1, Math.max(0, (flight.height - 45) / 50)) : 0;
        const blend = t * t * (3 - 2 * t);
        const offset = blend * (flight.height - center.y) * Math.tan(phi);
        camera.position.set(campusTarget.x + offset * Math.sin(theta), flight.height,
          campusTarget.z + offset * Math.cos(theta));
        eyeDirection.setFromSphericalCoords(1, phi, theta).negate().add(camera.position);
        camera.lookAt(eyeDirection);
      } else if (standing) {
        camera.position.fromArray(walkPosition);
        eyeDirection.setFromSphericalCoords(1, phi, theta).add(camera.position);
        camera.lookAt(eyeDirection);
      } else {
        const target = campusTarget ?? center;
        camera.position.setFromSphericalCoords(distance / zoom, phi, theta).add(target);
        camera.lookAt(target);
      }
      const lensZoom = flight ? flight.lens * zoom : standing ? zoom : 1;
      let near = standing ? .045 : radius * .025;
      if (campus) {
        // Preserve depth precision between closely spaced ground layers at altitude.
        // Keep even the bottom edge of the near plane above the tallest geometry.
        const clearanceAboveCampus = camera.position.y - bounds.max.y;
        const halfSlope = Math.tan(camera.fov * rad / 2) / lensZoom;
        near = Math.max(.5, .5 * clearanceAboveCampus / Math.hypot(1, halfSlope));
      }
      if (camera.zoom !== lensZoom || camera.near !== near) {
        camera.near = near;
        camera.zoom = lensZoom;
        camera.updateProjectionMatrix();
      }
      lightWetRoom(standing ? walkPosition : null);
      renderer.render(scene, camera);
    }

    function dispose() {
      cover?.style.removeProperty("--cover-shadow-space");
      reflections?.dispose();
      key.shadow.dispose();
      for (const room of wetRoomLights) room.lamp.shadow.dispose();
      ground.geometry.dispose();
      ground.material.dispose();
    }
    return { draw, dispose, selectView, views, pan, resetPan, flyLow };
  }

  for (const exhibit of document.querySelectorAll("[data-viewer]")) {
    const frameElement = exhibit.querySelector("[data-model-frame]");
    const stage = exhibit.querySelector("[data-viewport]");
    const poster = stage.querySelector(".model-poster");
    const loader = stage.querySelector("[data-model-loader]");
    const turntable = exhibit.hasAttribute("data-turntable");
    const campus = exhibit.hasAttribute("data-campus");
    const caption = exhibit.querySelector(".model-caption");
    const tools = exhibit.querySelector("[data-model-tools]");
    const zoomIn = tools.querySelector("[data-zoom-in]");
    const zoomOut = tools.querySelector("[data-zoom-out]");
    const zoomValue = tools.querySelector("[data-zoom-value]");
    const fullscreenButton = tools.querySelector("[data-model-fullscreen]");
    const status = exhibit.querySelector("[data-model-status]");
    const retry = exhibit.querySelector("[data-model-retry]");
    const retryLabel = retry.textContent;
    const mobile = touchFirst && Boolean(exhibit.dataset.mobileSrc);
    const onDemand = mobile && !turntable && !("IntersectionObserver" in window);
    const loadingText = loader.querySelector("[data-model-loading-text]");
    const viewButtons = exhibit.querySelector("[data-model-views]");
    const walkControls = exhibit.querySelector("[data-model-walk]");
    const eye = exhibit.dataset.eye ? JSON.parse(exhibit.dataset.eye) : null;
    const walkArea = eye?.walk;
    const walkGrid = walkArea?.grid;
    // Each row stores the start and exclusive end of its open spans as pairs of hex bytes.
    const walkRows = walkGrid?.rows.map(row => (row.match(/../g) || []).map(value => parseInt(value, 16)));
    const directions = campus ? campusDirections : walkDirections;
    const walkInputs = new Map();
    let walkPosition = eye?.position.slice();
    let lastStep;
    const initialOrbit = [
      Number(exhibit.dataset.azimuth || 34) * rad,
      (90 - Number(exhibit.dataset.elevation || 37)) * rad,
      Number(exhibit.dataset.zoom || 1.1),
    ];
    let defaultOrbit = initialOrbit;
    let currentView;
    let [theta, phi, zoom] = initialOrbit;
    const minZoom = .6;
    const maxZoom = Number(exhibit.dataset.maxZoom || 2.8);
    const pointers = new Map();
    let canvas;
    let renderer;
    let display;
    let loadedObject;
    let attempt;
    let resizeObserver;
    let state = "idle";
    let frame = 0;
    let inView = false;
    let lastRotation = 0;
    let loadingNotice;
    let loadTimeout;
    let lowDemand = mobile;
    let drag;
    let pinch;
    let nativeFullscreen = false;
    let fullscreenDialog;
    let fullscreenPending = false;

    function syncFullscreen(active) {
      exhibit.classList.toggle("is-fullscreen", active);
      fullscreenButton.textContent = active ? fullscreenButton.dataset.close : fullscreenButton.dataset.open;
      stopWalking();
      requestDraw();
      const focus = state === "failed" ? retry : campus && active ? canvas : fullscreenButton;
      focus.focus({ preventScroll: true });
    }

    function openFullscreenDialog() {
      const dialog = document.createElement("dialog");
      if (typeof dialog.showModal !== "function") return;
      const placeholder = document.createElement("div");
      placeholder.style.blockSize = `${exhibit.offsetHeight}px`;
      dialog.className = "model-fullscreen-dialog";
      dialog.setAttribute("aria-label", exhibit.getAttribute("aria-label"));
      exhibit.before(placeholder);
      document.body.append(dialog);
      dialog.append(exhibit);
      fullscreenDialog = dialog;
      dialog.addEventListener("close", () => {
        placeholder.replaceWith(exhibit);
        dialog.remove();
        fullscreenDialog = undefined;
        document.documentElement.classList.remove("has-model-dialog");
        syncFullscreen(false);
      }, { once: true });
      document.documentElement.classList.add("has-model-dialog");
      dialog.showModal();
      syncFullscreen(true);
    }

    function bindFullscreen() {
      const supportsNative = document.fullscreenEnabled && typeof exhibit.requestFullscreen === "function";
      const supportsDialog = typeof document.createElement("dialog").showModal === "function";
      fullscreenButton.hidden = !(supportsNative || supportsDialog);
      fullscreenButton.addEventListener("click", async () => {
        if (fullscreenPending) return;
        if (fullscreenDialog?.open) {
          fullscreenDialog.close();
          return;
        }
        if (document.fullscreenElement === exhibit) {
          await document.exitFullscreen();
          return;
        }
        if (state !== "ready") return;
        if (supportsNative) {
          fullscreenPending = true;
          try {
            await exhibit.requestFullscreen();
            return;
          } catch {
            // The host can deny native fullscreen, so keep a viewport-sized viewer available.
          } finally {
            fullscreenPending = false;
          }
        }
        if (state === "ready" && !fullscreenDialog) openFullscreenDialog();
      });
      document.addEventListener("fullscreenchange", () => {
        const expanded = document.fullscreenElement === exhibit;
        if (expanded === nativeFullscreen) return;
        nativeFullscreen = expanded;
        syncFullscreen(expanded);
      });
    }

    function clearLoadingTimers() {
      window.clearTimeout(loadingNotice);
      window.clearTimeout(loadTimeout);
    }

    function stopWalking() {
      walkInputs.clear();
      lastStep = undefined;
    }

    function walkable(x, z) {
      if (walkGrid) {
        const [originX, originZ] = walkGrid.origin;
        const column = Math.floor((x - originX) / walkGrid.cell);
        const row = walkRows[Math.floor((z - originZ) / walkGrid.cell)];
        if (!row) return false;
        for (let i = 0; i < row.length; i += 2) {
          if (row[i] <= column && column < row[i + 1]) return true;
        }
        return false;
      }
      return inWalkRect(x, z, walkArea.bounds) &&
        !(walkArea.obstacles || []).some(rect => inWalkRect(x, z, rect));
    }

    function takeStep(elapsed, strafe, forward, vertical = 0) {
      if (campus) {
        display.pan(strafe, forward, vertical, theta, zoom, elapsed);
        return;
      }
      const length = Math.hypot(strafe, forward);
      if (!length) return;
      const distance = (walkArea.speed ?? 1.2) * elapsed / length;
      const sin = Math.sin(theta);
      const cos = Math.cos(theta);
      const steps = walkGrid ? Math.max(1, Math.ceil(distance * length / (walkGrid.cell / 2))) : 1;
      const dx = (sin * forward - cos * strafe) * distance / steps;
      const dz = (cos * forward + sin * strafe) * distance / steps;
      // Check both axes in short steps so the camera can slide along a wall without crossing it.
      for (let i = 0; i < steps; i++) {
        const x = walkPosition[0] + dx;
        if (walkable(x, walkPosition[2])) walkPosition[0] = x;
        const z = walkPosition[2] + dz;
        if (walkable(walkPosition[0], z)) walkPosition[2] = z;
      }
    }

    function startWalking(input, key) {
      if (walkInputs.has(input)) return;
      walkInputs.set(input, key);
      if (walkInputs.size === 1) {
        takeStep(.075, ...directions[key]);
        lastStep = performance.now();
      }
      requestDraw();
    }

    function walkingFrame(now) {
      if (!walkInputs.size) return;
      let strafe = 0;
      let forward = 0;
      let vertical = 0;
      for (const key of new Set(walkInputs.values())) {
        const [side, ahead, up = 0] = directions[key];
        vertical += up;
        strafe += side;
        forward += ahead;
      }
      takeStep(Math.max(0, Math.min(.05, (now - lastStep) / 1000)), strafe, forward, vertical);
      lastStep = now;
      requestDraw();
    }

    function syncViewHelp() {
      const inside = currentView === "inside";
      const walking = inside && Boolean(walkArea);
      walkControls.hidden = !(walking || campus);
      exhibit.classList.toggle("is-walking", walking || campus);
      if (campus) canvas.setAttribute("aria-keyshortcuts", "W A S D ArrowUp ArrowLeft ArrowDown ArrowRight Shift Space");
      else if (walking) canvas.setAttribute("aria-keyshortcuts", "W A S D");
      else canvas.removeAttribute("aria-keyshortcuts");
      status.textContent = walking ? status.dataset.walkHint : inside ? status.dataset.insideHint : status.dataset.hint;
    }

    function release() {
      if (activeMobileViewer === suspend) {
        activeMobileViewer = undefined;
        queueMobileViewer();
      }
      clearLoadingTimers();
      attempt?.abort();
      attempt = undefined;
      cancelAnimationFrame(frame);
      frame = 0;
      resizeObserver?.disconnect();
      window.removeEventListener("resize", requestDraw);
      const previousCanvas = canvas;
      canvas = undefined;
      display?.dispose();
      display = undefined;
      disposeModel(loadedObject);
      loadedObject = undefined;
      renderer?.dispose();
      renderer?.forceContextLoss();
      renderer = undefined;
      previousCanvas?.remove();
      pointers.clear();
      pinch = undefined;
      drag = undefined;
      stopWalking();
      walkControls.hidden = true;
      exhibit.classList.remove("is-walking");
      loader.hidden = true;
      if (poster) poster.hidden = false;
      tools.hidden = true;
      stage.classList.remove("is-interactive");
    }

    function showOpenButton() {
      status.textContent = "";
      if (!onDemand) return;
      caption.hidden = false;
      retry.textContent = exhibit.dataset.mobileLabel;
      retry.hidden = false;
    }

    function suspend() {
      if (state !== "ready" && state !== "loading") return;
      if (nativeFullscreen || fullscreenDialog) return;
      state = "idle";
      release();
      showOpenButton();
    }

    function fail(message, error) {
      visibleMobileViewers.delete(exhibit);
      state = "failed";
      release();
      if (!poster) frameElement.hidden = true;
      caption.hidden = false;
      status.textContent = message;
      retry.textContent = retryLabel;
      retry.hidden = false;
      if (fullscreenDialog?.open) fullscreenDialog.close();
      if (document.fullscreenElement === exhibit) document.exitFullscreen().catch(() => retry.focus());
      if (error) console.warn("3D viewer:", error);
    }

    function paint() {
      const rotating = turntable && inView && !document.hidden && !reduceMotion.matches;
      const moving = mobile && !rotating && (pointers.size > 0 || walkInputs.size > 0);
      display.draw(stage.clientWidth, stage.clientHeight, theta, phi, zoom, walkPosition,
        nativeFullscreen || Boolean(fullscreenDialog), moving);
    }

    function requestDraw() {
      if (state !== "ready" || frame) return;
      frame = requestAnimationFrame(now => {
        frame = 0;
        try {
          if (turntable && inView && !document.hidden && !reduceMotion.matches) {
            if (!lastRotation || now - lastRotation >= (mobile ? 40 : 30)) {
              if (lastRotation) theta = (theta + Math.min(now - lastRotation, 100) * 2 * Math.PI / 70000) % (2 * Math.PI);
              lastRotation = now;
              paint();
            }
            requestDraw();
          } else {
            lastRotation = 0;
            walkingFrame(now);
            paint();
          }
        } catch (error) {
          fail(status.dataset.renderError, error);
        }
      });
    }

    function updateZoom() {
      zoomIn.disabled = zoom >= maxZoom;
      zoomOut.disabled = zoom <= minZoom;
      const value = "×" + (zoom / defaultOrbit[2]).toFixed(1);
      if (zoomValue.value !== value) zoomValue.value = value;
    }

    function moveView(azimuth, angle, magnification = zoom) {
      const nextTheta = azimuth % (2 * Math.PI);
      const inside = currentView === "inside";
      const nextPhi = Math.max(13 * rad, Math.min((inside ? 167 : campus ? 80 : 88) * rad, angle));
      const nextZoom = Math.max(minZoom, Math.min(maxZoom, magnification));
      if (theta === nextTheta && phi === nextPhi && zoom === nextZoom) return;
      theta = nextTheta;
      phi = nextPhi;
      zoom = nextZoom;
      updateZoom();
      requestDraw();
    }

    function changeZoom(factor) {
      const bound = factor > 1 ? maxZoom : minZoom;
      const nextZoom = zoom * factor;
      moveView(theta, phi, Math.abs(bound - nextZoom) < 1e-6 ? bound : nextZoom);
    }

    function configureViewButtons() {
      if (!display.views.length) return;
      if (currentView) {
        display.selectView(currentView);
        return;
      }
      const orbits = {
        building: initialOrbit,
        overview: initialOrbit,
        interior: [32 * rad, 28 * rad, eye?.cutawayBounds ? 1.05 : 1.22],
        parking: [14 * rad, 51 * rad, 1.24],
      };
      if (eye) {
        const [x, y, z] = eye.target.map((value, index) => value - eye.position[index]);
        orbits.inside = [Math.atan2(x, z), Math.acos(y / Math.hypot(x, y, z)), 1];
      }
      currentView = display.views[0];
      for (const view of display.views) {
        const control = document.createElement("button");
        control.type = "button";
        control.textContent = viewButtons.dataset[view];
        control.setAttribute("aria-pressed", String(view === currentView));
        control.addEventListener("click", () => {
          if (view === currentView) return;
          for (const sibling of viewButtons.children) {
            sibling.setAttribute("aria-pressed", String(sibling === control));
          }
          stopWalking();
          currentView = view;
          defaultOrbit = orbits[view];
          if (view === "inside") walkPosition = eye.position.slice();
          display.selectView(view);
          syncViewHelp();
          moveView(...defaultOrbit);
          updateZoom();
          requestDraw();
        });
        viewButtons.append(control);
      }
      viewButtons.hidden = false;
    }

    async function openModel() {
      if (state !== "idle") return;
      if (mobile && activeMobileViewer !== suspend) {
        activeMobileViewer?.();
        if (activeMobileViewer) return; // Fullscreen keeps its existing viewer.
        activeMobileViewer = suspend;
      }
      if (inView) for (const releaseOffscreen of offscreen) releaseOffscreen();
      state = "loading";
      const controller = new AbortController();
      attempt = controller;
      retry.hidden = true;
      caption.hidden = turntable;
      status.textContent = "";
      frameElement.hidden = false;
      loadingText.textContent = loadingText.dataset.loading;
      loader.hidden = false;
      loadingNotice = window.setTimeout(() => { loadingText.textContent = loadingText.dataset.delayed; }, 12000);
      loadTimeout = window.setTimeout(() => fail(status.dataset.loadError), 120000);
      let errorMessage = status.dataset.loadError;
      try {
        if (mobile && typeof WebGL2RenderingContext === "undefined") {
          errorMessage = status.dataset.error;
          throw new Error("WebGL 2 is unavailable");
        }
        const model = mobile
          ? await loadMobileModel(exhibit, controller.signal)
          : await loadModel(exhibit, controller.signal, false);
        if (attempt !== controller) {
          disposeModel(model.object);
          return;
        }
        loadedObject = model.object;
        errorMessage = status.dataset.error;
        canvas = document.createElement("canvas");
        canvas.className = "model-canvas";
        if (!turntable) canvas.tabIndex = 0;
        canvas.setAttribute("aria-label", exhibit.dataset.alt);
        canvas.setAttribute("role", "img");
        const activeCanvas = canvas;
        canvas.addEventListener("webglcontextlost", event => {
          if (canvas !== activeCanvas) return;
          event.preventDefault();
          fail(status.dataset.renderError);
        }, { once: true });
        renderer = new model.three.WebGLRenderer({
          canvas, alpha: true, antialias: !lowDemand || (mobile && turntable),
          powerPreference: lowDemand ? "default" : "high-performance",
        });
        errorMessage = status.dataset.renderError;
        if (mobile) improveMobileTextureSampling(model.object, renderer);
        display = prepareScene(model, renderer, eye, lowDemand, turntable, mobile, campus);
        if (!turntable) {
          configureViewButtons();
          stage.classList.add("is-interactive");
        }
        stage.append(canvas);
        if ("ResizeObserver" in window) {
          resizeObserver = new ResizeObserver(requestDraw);
          resizeObserver.observe(stage);
        } else {
          window.addEventListener("resize", requestDraw);
        }
        paint();
        clearLoadingTimers();
        attempt = undefined;
        state = "ready";
        if (poster) poster.hidden = true;
        loader.hidden = true;
        if (turntable) {
          requestDraw();
        } else {
          updateZoom();
          tools.hidden = false;
          syncViewHelp();
        }
      } catch (error) {
        if (attempt === controller) fail(errorMessage, error);
      }
    }

    function anchor(point) {
      return { ...point, theta, phi };
    }

    function pinchDistance() {
      const [first, second] = pointers.values();
      return Math.hypot(first.x - second.x, first.y - second.y);
    }

    function bindModelControls() {
      if (campus) tools.querySelector("[data-fly-low]").addEventListener("click", () => {
        stopWalking();
        display.flyLow();
        moveView(-75 * rad, 72 * rad, initialOrbit[2]);
        canvas.focus({ preventScroll: true });
        requestDraw();
      });
      tools.querySelector("[data-reset-view]").addEventListener("click", () => {
        stopWalking();
        if (currentView === "inside") walkPosition = eye.position.slice();
        if (campus) {
          display.resetPan();
          canvas.focus({ preventScroll: true });
        }
        moveView(...defaultOrbit);
        requestDraw();
      });
      if (campus) tools.addEventListener("click", event => {
        if (event.detail && event.target.closest(".model-zoom")) canvas.focus({ preventScroll: true });
      });
      zoomIn.addEventListener("click", () => changeZoom(1.2));
      zoomOut.addEventListener("click", () => changeZoom(1 / 1.2));

      stage.addEventListener("pointerdown", event => {
        if (state !== "ready" || event.button !== 0 || pointers.size === 2) return;
        const point = { x: event.clientX, y: event.clientY };
        if (campus) canvas.focus({ preventScroll: true });
        pointers.set(event.pointerId, point);
        stage.setPointerCapture(event.pointerId);
        if (pointers.size === 2) pinch = { distance: Math.max(1, pinchDistance()), zoom };
        else drag = anchor(point);
      });
      stage.addEventListener("pointermove", event => {
        if (!pointers.has(event.pointerId)) return;
        const point = { x: event.clientX, y: event.clientY };
        pointers.set(event.pointerId, point);
        if (pinch) moveView(theta, phi, pinch.zoom * pinchDistance() / pinch.distance);
        else if (drag) {
          const sign = currentView === "inside" ? 1 : -1;
          moveView(drag.theta + (point.x - drag.x) * .009 * sign, drag.phi - (point.y - drag.y) * .009);
        }
      });
      stage.addEventListener("lostpointercapture", event => {
        if (!pointers.delete(event.pointerId)) return;
        pinch = undefined;
        const remaining = pointers.values().next().value;
        drag = remaining ? anchor(remaining) : undefined;
        if (mobile && !remaining) requestDraw();
      });
      stage.addEventListener("wheel", event => {
        if (state !== "ready" || (document.activeElement !== canvas && !event.ctrlKey)) return;
        event.preventDefault();
        const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? stage.clientHeight : 1;
        changeZoom(Math.exp(-event.deltaY * unit * .0015));
      }, { passive: false });
      stage.addEventListener("keydown", event => {
        if (state !== "ready" || event.altKey || event.ctrlKey || event.metaKey) return;
        const directions = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
        if (event.key === "+" || event.key === "=") changeZoom(1.2);
        else if (event.key === "-" || event.key === "−") changeZoom(1 / 1.2);
        else if (!campus && directions[event.key]) {
          const [azimuth, elevation] = directions[event.key];
          const sign = currentView === "inside" ? -1 : 1;
          moveView(theta + azimuth * 8 * rad * sign, phi + elevation * 8 * rad);
        } else return;
        event.preventDefault();
      });
    }

    function bindWalkingControls() {
      const movementKey = event => {
        if (event.key === "Shift") return event.code || event.key;
        return event.code?.startsWith("Key") ? event.code.slice(3).toLowerCase() : event.key.toLowerCase();
      };
      const canMove = () => state === "ready" && inView && (campus || currentView === "inside");

      exhibit.addEventListener("keydown", event => {
        if (!canMove() || event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
        const input = movementKey(event);
        const key = campus ? panKeys[event.key] ?? input : input;
        if (!Object.hasOwn(directions, key)) return;
        if ((key === "ascend" || key === "descend") && event.target !== canvas) return;
        event.preventDefault();
        if (!event.repeat) startWalking(input, key);
      });
      window.addEventListener("keyup", event => walkInputs.delete(movementKey(event)));
      window.addEventListener("blur", stopWalking);
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) stopWalking();
      });
      exhibit.addEventListener("focusout", event => {
        if (!exhibit.contains(event.relatedTarget)) stopWalking();
      });

      for (const button of exhibit.querySelectorAll("[data-walk-key]")) {
        const key = button.dataset.walkKey;
        button.addEventListener("pointerdown", event => {
          if (!canMove() || event.button !== 0) return;
          if (campus) {
            event.preventDefault();
            canvas.focus({ preventScroll: true });
          }
          button.setPointerCapture(event.pointerId);
          startWalking(event.pointerId, key);
        });
        for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
          button.addEventListener(type, event => walkInputs.delete(event.pointerId));
        }
        button.addEventListener("contextmenu", event => event.preventDefault());
        button.addEventListener("click", event => {
          // Keyboard and assistive-technology clicks have no pointer press.
          if (!canMove() || event.detail !== 0) return;
          takeStep(.16, ...directions[key]);
          requestDraw();
        });
      }
    }

    if (turntable) {
      function resumeRotation() {
        lastRotation = 0;
        requestDraw();
      }
      reduceMotion.addEventListener("change", resumeRotation);
      document.addEventListener("visibilitychange", resumeRotation);
    } else {
      bindModelControls();
      bindFullscreen();
      if (walkArea || campus) bindWalkingControls();
    }

    retry.addEventListener("click", () => {
      if (state === "failed") {
        lowDemand = mobile || status.textContent !== status.dataset.loadError;
        state = "idle";
      } else if (!onDemand || state !== "idle") {
        return;
      }
      openModel();
    });
    frameElement.hidden = false;
    if (onDemand) showOpenButton();
    if ("IntersectionObserver" in window) {
      const autoObserver = new IntersectionObserver(entries => {
        inView = entries[entries.length - 1].isIntersecting;
        if (mobile) {
          if (!inView) {
            visibleMobileViewers.delete(exhibit);
            suspend();
          } else if (state !== "failed") {
            visibleMobileViewers.set(exhibit, openModel);
          }
          queueMobileViewer();
        } else if (inView) {
          offscreen.delete(suspend);
          openModel();
        } else {
          offscreen.add(suspend);
          stopWalking();
        }
        if (turntable) requestDraw();
      }, { rootMargin: mobile || turntable ? "0px" : "160px 0px" });
      autoObserver.observe(exhibit);
    } else {
      inView = true;
      if (!onDemand) openModel();
    }
  }
})();
