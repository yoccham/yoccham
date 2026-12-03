/* ==========================================================================
   Minecraft World - インタラクティブJavaScript (script.js)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {

  /* ==========================================================================
     1. モバイルナビゲーションメニューの制御
     ========================================================================== */
  const menuToggle = document.getElementById('menu-toggle');
  const navLinks = document.querySelector('.nav-links');
  const navItems = document.querySelectorAll('.nav-link');

  menuToggle.addEventListener('click', () => {
    navLinks.classList.toggle('active');
    const icon = menuToggle.querySelector('i');
    if (navLinks.classList.contains('active')) {
      icon.className = 'fas fa-times';
    } else {
      icon.className = 'fas fa-bars';
    }
  });

  // メニューリンククリック時にメニューを閉じる
  navItems.forEach(item => {
    item.addEventListener('click', () => {
      navLinks.classList.remove('active');
      menuToggle.querySelector('i').className = 'fas fa-bars';
    });
  });


  /* ==========================================================================
     2. スクロールアニメーション (Scroll Reveal)
     ========================================================================== */
  const revealElements = document.querySelectorAll('.reveal');

  const revealOnScroll = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('active');
        // 一度表示されたら監視を解除してパフォーマンス向上
        observer.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.15, // 15%見えたらトリガー
    rootMargin: '0px 0px -50px 0px'
  });

  revealElements.forEach(el => revealOnScroll.observe(el));


  /* ==========================================================================
     3. 歴史タイムラインのバージョン切り替え
     ========================================================================== */
  const timeBtns = document.querySelectorAll('.time-btn');
  const timelineContents = document.querySelectorAll('.timeline-content');

  timeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      // 全ボタンのアクティブ解除
      timeBtns.forEach(b => b.classList.remove('active'));
      // クリックしたボタンのアクティブ化
      btn.classList.add('active');

      const targetVer = btn.getAttribute('data-ver');

      // 全コンテンツの非表示
      timelineContents.forEach(content => {
        content.classList.remove('active');
      });

      // 対象コンテンツの表示
      const targetContent = document.getElementById(`content-${targetVer}`);
      if (targetContent) {
        targetContent.classList.add('active');
      }
    });
  });


  const tabButtons = document.querySelectorAll('.tab-btn');
  const tabPanels = document.querySelectorAll('.tab-content');
  for (const button of tabButtons) {
    button.addEventListener('click', () => {
      for (const tab of tabButtons) {
        tab.classList.toggle('active', tab === button);
        tab.setAttribute('aria-pressed', String(tab === button));
      }
      for (const panel of tabPanels) panel.classList.toggle('active', panel.id === `tab-${button.dataset.tab}`);
    });
  }
});
