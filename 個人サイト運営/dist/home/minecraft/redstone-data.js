const circuitCategories = {
  basics: '信号の基礎', doors: '扉・隠し通路', farms: '自動収穫', storage: '倉庫・加工', machines: '装置・工作'
};
const circuitPriorities = {
  simple: '作りやすさ', useful: '実用性', small: '省スペース', fun: '見た目・ロマン', learn: '回路の勉強'
};
const circuitBlocks = {
  stone: ['石（不透過のフルブロック）', 'stone'],
  glass: ['ガラス', 'glass'],
  dirt: ['土', 'dirt'],
  water: ['水源', 'water_still'],
  lever: ['レバー', 'lever'],
  stone_button: ['石のボタン', 'stone'],
  stone_pressure_plate: ['石の感圧板', 'stone'],
  redstone_wire: ['レッドストーンダスト', 'redstone_dust_line0'],
  redstone_torch: ['レッドストーントーチ', 'redstone_torch'],
  redstone_wall_torch: ['レッドストーントーチ（壁）', 'redstone_torch'],
  repeater: ['レッドストーンリピーター', 'repeater'],
  comparator: ['レッドストーンコンパレーター', 'comparator'],
  redstone_lamp: ['レッドストーンランプ', 'redstone_lamp'],
  iron_door: ['鉄のドア', 'iron_door_bottom'],
  sticky_piston: ['粘着ピストン', 'piston_top_sticky'],
  piston: ['ピストン', 'piston_top'],
  observer: ['オブザーバー', 'observer_front'],
  sugar_cane: ['サトウキビ', 'sugar_cane'],
  bamboo: ['竹', 'bamboo_stage0'],
  hopper: ['ホッパー', 'hopper_top'],
  chest: ['チェスト', 'chest'],
  furnace: ['かまど', 'furnace_top'],
  rail: ['レール', 'rail'],
  composter: ['コンポスター', 'composter_top'],
  crafter: ['クラフター', 'crafter_top'],
  note_block: ['音符ブロック', 'note_block'],
  gold_block: ['金ブロック', 'gold_block'],
  white_wool: ['白色の羊毛', 'white_wool'],
};

const dust = 'redstone_wire';
const lever = 'lever[face=floor,facing=north]';
const button = 'stone_button[face=floor,facing=north]';
const lamp = 'redstone_lamp';
// The state stores the input side for comparators and repeaters.
const opposite = {north:'south', south:'north', east:'west', west:'east'};
const comp = facing => `comparator[facing=${opposite[facing]}]`;
const repeat = (facing, delay = 1) => `repeater[facing=${opposite[facing]},delay=${delay}]`;
const hopper = (facing = 'down') => `hopper[facing=${facing}]`;
const chest = 'chest[facing=north]';
const stone = 'stone';
const row = (y, z, x, ...states) => states.flatMap((state, offset) => state ? [[x + offset, y, z, state]] : []);
const floor = (width, depth) => Array.from({length: depth}, (_, z) => row(0, z, 0, ...Array(width).fill(stone))).flat();

const circuitPlans = [
  {
    id:'lever-lamp', name:'レバーで点灯するランプ', category:'basics', level:1, tags:['simple','small','learn'],
    why:'材料が少なく、入力・配線・出力を一度に覚えられます。',
    description:'レバーのオン・オフを、ダスト2個でランプに伝えます。',
    cells:[...floor(4,1), ...row(1,0,0,lever,dust,dust,lamp)],
    steps:['土台の列に合わせて、レバー、ダスト2個、ランプを西から順に置く。','レバーを入れると点灯。切ると短い時間差で消灯する。']
  },
  {
    id:'signal-inverter', name:'トーチで信号を反転するNOT回路', category:'basics', level:1, tags:['simple','small','learn'],
    why:'センサーが反応していないときだけ点灯させるなど、逆向きの条件に使えます。',
    description:'レバーを入れたときに消え、切ったときに点くランプです。',
    cells:[...floor(4,1), ...row(1,0,0,lever,repeat('east'),stone,'redstone_wall_torch[facing=east]'), [3,2,0,lamp]],
    steps:['リピーターを東に向けて石に接続する。石の東の側面にトーチを付け、その真上にランプを置く。','レバーを切った状態では点灯。オンで石が通電し、トーチとランプが消える。']
  },
  {
    id:'double-switch', name:'2つそろったときだけ点くAND回路', category:'basics', level:2, tags:['learn','fun'],
    why:'2つの操作がそろう条件を、トーチの反転で作れます。',
    description:'左右のレバーが両方オンのときだけ、中央のランプが点灯します。',
    cells:[...floor(4,3),
      ...row(1,0,0,lever,repeat('east'),stone,'redstone_wall_torch[facing=east]'),
      ...row(1,2,0,lever,repeat('east'),stone,'redstone_wall_torch[facing=east]'),
      ...row(1,1,3,dust), [4,0,1,stone],[4,1,1,repeat('east')],[5,1,1,stone],[5,2,1,'redstone_torch'],[5,3,1,lamp]],
    steps:['左右に同じ反転器を置き、2本のトーチに挟まれた位置にダストを置く。','中央のダストから東向きリピーターで石に入力し、石の上にトーチ、その上にランプを置く。','どちらか一方でもレバーがオフなら消灯。両方オンで点灯する。']
  },
  {
    id:'signal-delay', name:'リピーターで点灯を遅らせる回路', category:'basics', level:1, tags:['simple','learn'],
    why:'違う時間にピストンを動かす回路へ応用できます。',
    description:'4段階に設定したリピーターを2台通し、出力を約0.8秒遅らせます。',
    cells:[...floor(5,1), ...row(1,0,0,lever,repeat('east',4),repeat('east',4),dust,lamp)],
    steps:['リピーター2台を東向きに置く。各リピーターを右クリック3回で最大遅延の4にする。','レバーを切り替えてから、少し遅れてランプが変わることを確認する。']
  },
  {
    id:'clock', name:'停止できるコンパレーター式クロック', category:'basics', level:2, tags:['small','learn','useful'],
    why:'短いパルスを繰り返す装置のタイマーになり、レバー1つで止められます。',
    description:'減算モードのコンパレーターへ出力を戻して、連続パルスを発生させます。',
    cells:[...floor(4,3), ...row(1,0,0,lever,'comparator[facing=west,mode=subtract]',dust,lamp),
      ...row(1,1,1,repeat('north'),dust), ...row(1,2,1,dust,dust)],
    steps:['東向きコンパレーターを右クリックして、先端の小さなトーチが点く減算モードにする。','ダストを南へ回し、北向きリピーターをコンパレーターの横に入れる。','レバーをオンにすると(X2,Z0)のダストが点滅する。ランプは消灯が遅いため点灯して見える場合がある。停止するとダストもランプも消える。']
  },
  {
    id:'iron-door', name:'両側から開ける鉄のドア', category:'doors', level:1, tags:['simple','small','useful'],
    why:'配線が不要で、入口を通ったあと自動で閉まります。',
    description:'鉄のドアを両側の石の感圧板から開けます。',
    cells:[...floor(3,3),[1,1,0,'stone_pressure_plate'],[1,1,1,'iron_door[facing=north,half=lower,hinge=left]'],
      [1,2,1,'iron_door[facing=north,half=upper,hinge=left]'],[1,1,2,'stone_pressure_plate']],
    steps:['中央に鉄のドアを普通に置く。高さ2段はドア1枚で自動的に埋まる。','ドアの北と南に感圧板を1枚ずつ置く。どちらからでも踏むと開き、離れると閉じる。','石の感圧板にはプレイヤーやMobが反応する。侵入を防ぎたい入口ではボタンに変更する。']
  },
  {
    id:'piston-door', name:'2×2 粘着ピストンドア', category:'doors', level:4, tags:['fun','learn'],
    why:'両側から4枚の壁材を押し引きするので、秘密基地の入口に向きます。',
    description:'左右2段ずつの粘着ピストンで、幅2・高さ2の通路を開閉します。',
    cells:[...floor(10,6),
      ...row(1,2,0,stone,'sticky_piston[facing=east]',stone,null,null,stone,'sticky_piston[facing=west]',stone),
      ...row(2,2,0,stone,'sticky_piston[facing=east]',stone,null,null,stone,'sticky_piston[facing=west]',stone),
      [0,1,3,repeat('north')],[7,1,3,repeat('north')],...row(1,4,0,...Array(10).fill(dust)),[3,1,5,lever],
      [9,1,3,dust],[9,1,2,dust],[9,1,1,stone],[9,2,1,dust],
      ...row(1,0,0,...Array(10).fill(stone)),...row(2,0,0,...Array(10).fill(dust)),[6,2,0,repeat('west')],
      [0,1,1,stone],[7,1,1,stone],[0,2,1,repeat('south')],[7,2,1,repeat('south')]],
    steps:['Y1・Y2ともに、左の粘着ピストンは東、右は西。オフ状態の通路（Z2）の空きはX3・X4。可動部の石をX2・X5に置く。','Y1の石には北向きのリピーター、Y2の石には南向きのリピーターからそれぞれ入力する。東端のX9でダストを1段上げ、上下の回路をつなぐ。Y2の途中に西向きリピーターを入れて上段の信号を延ばす。(X9,Y2,Z2)は空けておく。','レバーのオンで閉じ、オフで開く。入口を装飾するときはピストンの可動部と東端の配線をふさがない。']
  },
  {
    id:'hidden-floor', name:'床に隠す1マスの落とし口', category:'doors', level:2, tags:['fun','small'],
    why:'回路を隣の壁内に収めると、床が1マスだけ動く演出を作れます。',
    width:5, description:'横向き粘着ピストンで床材を引き、下への入口を開けます。',
    cells:[...row(0,0,0,stone,stone,stone),...row(0,1,0,stone,stone,stone,stone),...row(1,0,0,lever,repeat('east'),'sticky_piston[facing=east]',stone)],
    steps:['閉じた床の位置はX4,Z0。真下(Y0)を空け、その下に梯子や安全な足場を用意する。','レバーをオフにして東向き粘着ピストンの隣（X3）へ可動床の石を置く。','レバーのオンでX4の穴が閉じ、オフでX3に石が戻って開く。']
  },
  {
    id:'cane', name:'サトウキビの全自動収穫と回収', category:'farms', level:3, tags:['useful','learn'],
    why:'紙やロケット花火の材料を集められ、オブザーバーの基本も学べます。',
    description:'3段目を検知して2段目を収穫。土の下のホッパー付きトロッコからチェストに集めます。',
    cells:[
      [1,-3,1,chest],[1,-2,1,hopper()],[1,-1,1,'rail[shape=north_south]'], [1,0,1,'dirt'],
      [1,1,1,'sugar_cane'],[2,0,1,'water'],[2,-1,1,stone],[3,0,1,stone],[2,0,0,stone],[2,0,2,stone],
      [1,0,2,stone],[1,1,2,stone],[1,2,2,'piston[facing=north]'],[1,3,2,'observer[facing=north]'],
      [1,1,3,stone],[1,2,3,stone],[1,3,3,dust],
      ...[1,2,3].flatMap(y=>[[1,y,0,'glass'],[0,y,1,'glass'],[2,y,1,'glass'],[0,y,0,'glass'],[2,y,0,'glass'],[0,y,2,'glass'],[2,y,2,'glass']]),[1,4,1,'glass'],
      [1,-1,0,stone],[1,-1,2,stone]],
    extras:['ホッパー付きトロッコ × 1'],
    steps:['下からチェスト、下向きホッパー、レールを重ね、ホッパー付きトロッコをレールに置いてから土でふたをする。前後に石を置いてトロッコを止める。','土の東に水源を1個置き、ガラスの囲いを作る前に土へサトウキビを植える。','北向きピストン、その真上に顔を北に向けたオブザーバーを置く。オブザーバーの背後のダストは図のように石の上へ置く。','チャンクが読み込まれ、成長できる距離で待つ。3段に伸びると1段目が残り、落ちたアイテムがチェストに入る。']
  },
  {
    id:'bamboo', name:'竹の全自動収穫と回収', category:'farms', level:3, tags:['useful','small'],
    why:'足場や木材を作る竹の供給源になります。サトウキビと違い水を使いません。',
    description:'3段目まで伸びた竹を検知し、2段目から上をピストンで刈ります。',
    cells:[
      [1,-3,1,chest],[1,-2,1,hopper()],[1,-1,1,'rail[shape=north_south]'],[1,-1,0,stone],[1,-1,2,stone],
      [1,0,1,'dirt'],[1,1,1,'bamboo'],[1,0,2,stone],[1,1,2,stone],
      [1,2,2,'piston[facing=north]'],[1,3,2,'observer[facing=north]'],[1,1,3,stone],[1,2,3,stone],[1,3,3,dust],
      ...[1,2,3].flatMap(y=>[[1,y,0,'glass'],[0,y,1,'glass'],[2,y,1,'glass'],[0,y,0,'glass'],[2,y,0,'glass'],[0,y,2,'glass'],[2,y,2,'glass']]),[1,4,1,'glass']],
    extras:['ホッパー付きトロッコ × 1'],
    steps:['チェスト、下向きホッパー、レール、ホッパー付きトロッコを組み、その上を土でふさぐ。土に竹を1本植える。','顔を竹の方向（北）に向けたオブザーバーを、同じ北向きピストンの真上に置く。背面の石の上をダストでつなぐ。','成長できる明るさを確保する。竹を植えた列の3段目は空け、周囲を囲ってドロップが土へ落ちるようにする。']
  },
  {
    id:'auto-smelter', name:'チェスト式の自動かまど', category:'storage', level:2, tags:['simple','useful','small'],
    why:'鉱石や食料をまとめて入れれば、燃料補充から回収までホッパーが担当します。',
    description:'上から素材、横から燃料を送り、下のチェストへ精錬品を集めます。',
    cells:[[1,0,1,chest],[1,1,1,hopper()],[1,2,1,'furnace[facing=north]'],[1,3,1,hopper()],[1,4,1,chest],
      [0,2,1,hopper('east')],[0,3,1,chest]],
    steps:['下のチェストへ向けてホッパーを付け、かまどを上に載せる。','かまどの上面に下向き、横から東向きのホッパーを付ける。各ホッパーの上にチェストを付ける。','上のチェストに素材、低いほうのチェストに燃料を入れ、最下段のチェストで回収する。']
  },
  {
    id:'composter', name:'植物を入れるだけの骨粉製造機', category:'storage', level:1, tags:['simple','useful','small'],
    why:'余った種や農作物をまとめて骨粉にできます。',
    description:'ホッパーで材料を投入して、できあがった骨粉を下に搬出します。',
    cells:[[0,0,0,chest],[0,1,0,hopper()],[0,2,0,'composter'],[0,3,0,hopper()],[0,4,0,chest]],
    steps:['下からチェスト、下向きホッパー、コンポスター、下向きホッパー、チェストの順に積む。','上に種などの堆肥化できる素材を入れる。コンポスターが満杯になると下のチェストに骨粉がたまる。']
  },
  {
    id:'chest-lamp', name:'荷物が入ると点く倉庫ランプ', category:'storage', level:2, tags:['small','useful','learn'],
    why:'出力チェストに品物が届いたか、遠くから確認できます。',
    description:'チェストを読むコンパレーターとリピーターで、1個から反応します。',
    cells:[...floor(4,1), ...row(1,0,0,chest,comp('east'),repeat('east'),lamp)],
    steps:['チェストの東に、東向きコンパレーターと東向きリピーターを並べ、最後にランプを置く。','コンパレーターは初期の比較モード。チェストに1個入れると点き、空にすると消える。']
  },
  {
    id:'item-filter', name:'ホッパー式アイテム仕分け', category:'storage', level:4, tags:['useful','learn'],
    why:'チェストの中身を種類別に分ける倉庫作りへ進めます。',
    description:'上の投入口から、指定した1種類だけを下のチェストへ流します。ほかは横のチェストへ送ります。',
    cells:[
      [0,-1,0,chest],[0,0,0,hopper()],[0,1,0,hopper()],[0,2,0,hopper('east')],[0,3,0,hopper('east')],[0,4,0,chest],[1,3,0,chest],
      [0,1,1,stone],[0,2,1,comp('south')],[0,1,2,stone],[0,2,2,dust],[0,1,3,stone],[0,2,3,dust],
      ...row(0,4,0,stone,stone,stone,stone),...row(1,4,0,dust,repeat('east'),dust,dust),
      ...[1,2,3].flatMap(z=>[[3,0,z,stone],[3,1,z,dust]]),
      [2,0,1,stone],[2,1,1,repeat('west')],[1,1,1,stone],[1,1,0,'redstone_wall_torch[facing=north]']],
    extras:['仕分ける素材 × 41（64個スタックできるもの）','金床で名前を変えたフィルター専用品 × 4（64個スタックできるもの）'],
    steps:['Y1とY0の回収ホッパーは両方下向き。Y0のホッパーが、Y1のホッパーが止まっている間も中身を下のチェストへ引き出す。Y2の仕分けホッパーは東向き。まず(X1,Y2,Z0)に仮ブロックを置き、その西面にスニークしながらホッパーを取り付けてから仮ブロックを外す。Y3の搬送ホッパーは東のチェストへ向ける。','Y2のホッパーには左端に仕分けたい素材41個、残り4枠に名前を変えた専用品を1個ずつ入れる。信号が届くにはダスト3個分の強さが必要。3個目は南端で1段下げる。Y1の壁のトーチは通常点灯し、回収ホッパーを止める。','Y4の投入口から別の素材を一つ入れ、横のチェストを確認する。対象素材も一つ入れ、下への仕分けを確認する。フィルター専用品は投入口へ入れない。']
  },
  {
    id:'paper-crafter', name:'紙を自動で作るクラフター', category:'machines', level:3, tags:['fun','useful','learn'],
    why:'コンパレーターで材料のそろい具合を読み取り、紙を作れるときだけクラフターを動かします。',
    description:'サトウキビが横一列の3枠にそろうたび、東のチェストへ紙を3枚送ります。',
    cells:[...floor(4,8),
      ...row(1,2,0,dust,comp('west'),'crafter[orientation=east_up]',chest),
      ...[3,4,5,6].map(z=>[0,1,z,dust]), ...row(1,7,0,dust,dust,dust,dust),
      [3,1,6,repeat('north')],[3,1,5,dust],[3,1,4,dust],[2,1,4,dust],[2,1,3,repeat('north')],
      [2,2,2,hopper()],[2,3,2,chest],[2,2,1,stone],[2,3,1,lever]],
    steps:[
      'クラフターの排出口を東のチェストへ向ける。上には下向きホッパーと素材用のチェストを重ねる。クラフターの上段3枠は使える状態にし、残り6枠をクリックして無効化する。',
      'クラフターの西に、出力が西向きのコンパレーターを比較モードのまま置く。出力の先からダストを南へ伸ばし、南端で東へ曲げて合計9個並べる。9個目から図の北向きリピーター2台を通してクラフターへ戻す。',
      'レバーをオフにして、上のチェストにサトウキビを入れる。使える3枠がすべて埋まったときだけ信号が9個目のダストに届き、東のチェストへ紙を3枚送る。サトウキビが1本か2本のときは次の材料が届くまで待つ。',
      '材料の供給を止めるには、ホッパーの北にある石の上のレバーをオンにする。再開するときはレバーをオフに戻す。'
    ]
  },
  {
    id:'note-chime', name:'音色を選ぶ三連チャイム', category:'machines', level:2, tags:['fun','small','simple'],
    why:'建物の呼び鈴や、遊べる音楽の仕掛けに使えます。',
    description:'金・羊毛・土で音色を変え、3つのボタンから個別に鳴らします。',
    cells:[...floor(5,2),
      [0,0,0,'gold_block'],[2,0,0,'white_wool'],[4,0,0,'dirt'],
      [0,1,0,'note_block[note=6]'],[2,1,0,'note_block[note=10]'],[4,1,0,'note_block[note=13]'],
      [0,1,1,button],[2,1,1,button],[4,1,1,button]],
    steps:['金・白色の羊毛・土を2マス間隔で置き、真上に音符ブロックを載せる。音符ブロックの上の空間は空ける。','新品の音符ブロックを左から6回、10回、13回右クリックして音高を設定する。','南隣の足元に石のボタンを付ける。どれか押して、その列だけ鳴ることを確かめる。']
  }
];
