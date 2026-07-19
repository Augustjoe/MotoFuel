(() => {
  const screens = [...document.querySelectorAll('.screen')];
  const nav = document.querySelector('.bottom-nav');
  const navItems = [...document.querySelectorAll('.nav-item')];
  const toast = document.querySelector('#toast');
  const modal = document.querySelector('#record-modal');
  let toastTimer;

  function showToast(message) {
    window.clearTimeout(toastTimer);
    toast.textContent = message;
    toast.classList.add('show');
    toastTimer = window.setTimeout(() => toast.classList.remove('show'), 2200);
  }

  function showScreen(name) {
    screens.forEach((screen) => screen.classList.toggle('active', screen.dataset.screen === name));
    const isStandalone = name === 'add' || name === 'onboarding';
    nav.classList.toggle('hidden', isStandalone);
    navItems.forEach((item) => item.classList.toggle('active', item.dataset.go === name));
    const activeScreen = document.querySelector(`.screen[data-screen="${name}"] .scroll-content`);
    if (activeScreen) activeScreen.scrollTop = 0;
  }

  document.querySelectorAll('[data-go]').forEach((button) => {
    button.addEventListener('click', () => showScreen(button.dataset.go));
  });

  document.querySelectorAll('.add-trigger').forEach((button) => {
    button.addEventListener('click', () => showScreen('add'));
  });

  ['#show-onboarding', '#home-help', '#settings-onboarding'].forEach((selector) => {
    document.querySelector(selector)?.addEventListener('click', () => showScreen('onboarding'));
  });

  document.querySelector('#vehicle-form').addEventListener('submit', (event) => {
    event.preventDefault();
    showScreen('home');
    showToast('车辆已创建 · 这是原型演示');
  });

  const liters = document.querySelector('#liters');
  const amount = document.querySelector('#amount');
  const price = document.querySelector('#calculated-price');

  function updatePrice() {
    const litersValue = Number.parseFloat(liters.value);
    const amountValue = Number.parseFloat(amount.value);
    price.textContent = litersValue > 0 && Number.isFinite(amountValue)
      ? `¥ ${(amountValue / litersValue).toFixed(2)} / L`
      : '等待输入';
  }

  liters.addEventListener('input', updatePrice);
  amount.addEventListener('input', updatePrice);

  const fullTank = document.querySelector('#full-tank');
  const fullTankCopy = document.querySelector('#full-tank-copy');
  const calculationPreview = document.querySelector('#calculation-preview');

  fullTank.addEventListener('change', () => {
    if (fullTank.checked) {
      fullTankCopy.textContent = '加满后可生成新的油耗结果';
      calculationPreview.classList.remove('pending');
      calculationPreview.innerHTML = '<span class="preview-icon">✓</span><span><strong>预计生成有效油耗</strong><small>区间 186.1 km，包含本次加油</small></span>';
    } else {
      fullTankCopy.textContent = '本次油量将在下一次加满时合并';
      calculationPreview.classList.add('pending');
      calculationPreview.innerHTML = '<span class="preview-icon">i</span><span><strong>本次不单独计算油耗</strong><small>记录会保留，并合并到下一个满箱区间</small></span>';
    }
  });

  const moreToggle = document.querySelector('#more-toggle');
  const moreFields = document.querySelector('#more-fields');
  const moreChevron = document.querySelector('#more-chevron');
  moreToggle.addEventListener('click', () => {
    const nextExpanded = moreToggle.getAttribute('aria-expanded') !== 'true';
    moreToggle.setAttribute('aria-expanded', String(nextExpanded));
    moreFields.hidden = !nextExpanded;
    moreChevron.textContent = nextExpanded ? '⌃' : '⌄';
  });

  document.querySelector('#fuel-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const odometer = Number.parseFloat(document.querySelector('#odometer').value);
    const litersValue = Number.parseFloat(liters.value);
    if (!Number.isFinite(odometer) || !Number.isFinite(litersValue) || litersValue <= 0) {
      showToast('请检查里程和加油量');
      return;
    }
    showScreen('home');
    showToast(fullTank.checked ? '记录已保存 · 新油耗 2.79 L/100km' : '记录已保存 · 等待下次加满后计算');
  });

  document.querySelectorAll('[data-record]').forEach((button) => {
    button.addEventListener('click', () => { modal.hidden = false; });
  });
  document.querySelector('#close-modal').addEventListener('click', () => { modal.hidden = true; });
  modal.addEventListener('click', (event) => { if (event.target === modal) modal.hidden = true; });

  document.querySelectorAll('[data-toast]').forEach((button) => {
    button.addEventListener('click', () => showToast(button.dataset.toast));
  });

  document.querySelectorAll('.filter-chip').forEach((button) => {
    button.addEventListener('click', () => {
      button.parentElement.querySelectorAll('.filter-chip').forEach((item) => item.classList.remove('active'));
      button.classList.add('active');
      showToast(`筛选：${button.textContent.trim()} · 原型演示`);
    });
  });

  document.querySelectorAll('.range-tabs button').forEach((button) => {
    button.addEventListener('click', () => {
      button.parentElement.querySelectorAll('button').forEach((item) => item.classList.remove('active'));
      button.classList.add('active');
      showToast(`统计范围：${button.textContent}`);
    });
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !modal.hidden) modal.hidden = true;
  });
})();

