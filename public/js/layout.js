async function loadHeader(navItems, onNavClick) {
  const headerHost = document.getElementById('headerHost');
  if (!headerHost) return;

  const res = await fetch('/components/header.html');
  if (res.ok) {
    headerHost.innerHTML = await res.text();
  }

  const nav = document.getElementById('headerNav');
  if (nav && Array.isArray(navItems)) {
    nav.innerHTML = navItems
      .map((item, idx) => `<button class="sf-top-pill ${idx === 0 ? 'active' : ''}" data-tab="${item.id}">${item.label}</button>`)
      .join('');

    nav.querySelectorAll('.sf-top-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        nav.querySelectorAll('.sf-top-pill').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        if (onNavClick) onNavClick(btn.dataset.tab);
      });
    });
  }
}

async function logout() {
  await fetch('/api/auth/logout', { method: 'POST' });
  const isAdmin = window.location.pathname.startsWith('/admin');
  window.location.href = isAdmin ? '/admin/login' : '/login';
}
