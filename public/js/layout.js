async function loadLayoutComponents() {
  const [sidebarRes, headerRes] = await Promise.all([
    fetch('/components/sidebar.html'),
    fetch('/components/header.html')
  ]);

  const sidebarHost = document.getElementById('sidebarHost');
  const headerHost = document.getElementById('headerHost');

  if (sidebarHost && sidebarRes.ok) {
    sidebarHost.innerHTML = await sidebarRes.text();
  }
  if (headerHost && headerRes.ok) {
    headerHost.innerHTML = await headerRes.text();
  }

  document.querySelectorAll('.sf-nav-item, .sf-top-pill').forEach((el) => {
    el.addEventListener('click', () => {
      const group = el.classList.contains('sf-nav-item') ? '.sf-nav-item' : '.sf-top-pill';
      document.querySelectorAll(group).forEach((item) => item.classList.remove('active'));
      el.classList.add('active');
    });
  });
}

async function logout() {
  await fetch('/api/auth/logout', { method: 'POST' });
  const isAdmin = window.location.pathname.startsWith('/admin');
  window.location.href = isAdmin ? '/admin/login' : '/login';
}
