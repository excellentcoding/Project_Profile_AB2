async function loadProfile() {
  try {
    const response = await fetch('/api/profile');
    if (!response.ok) throw new Error('Profil sekolah tidak tersedia.');

    const profile = await response.json();
    document.querySelectorAll('[data-summary]').forEach((element) => {
      element.textContent = profile.summary;
    });
    document.querySelector('[data-level]').textContent = 'SMA';
    document.querySelector('[data-npsn]').textContent = profile.npsn;
    document.querySelector('[data-organization]').textContent = profile.organization;
    document.querySelector('[data-tagline]').textContent = profile.tagline;
    document.querySelector('[data-address]').textContent = profile.foundationAddress;

    const emailLink = document.querySelector('[data-email]');
    emailLink.href = `mailto:${profile.foundationEmail}`;
    emailLink.firstChild.textContent = profile.foundationEmail;

    const sourceList = document.querySelector('[data-sources]');
    sourceList.replaceChildren(...profile.sources.map((source) => {
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.href = source.url;
      link.target = '_blank';
      link.rel = 'noreferrer';

      const text = document.createElement('span');
      const title = document.createElement('strong');
      const detail = document.createElement('small');
      title.textContent = source.label;
      detail.textContent = source.detail;
      text.append(title, detail);

      const arrow = document.createElement('span');
      arrow.className = 'source-arrow';
      arrow.setAttribute('aria-hidden', 'true');
      arrow.textContent = '↗';
      link.append(text, arrow);
      item.append(link);
      return item;
    }));
  } catch (error) {
    console.error(error);
  }
}

loadProfile();