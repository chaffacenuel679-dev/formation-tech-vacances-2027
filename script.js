const form = document.getElementById('form');
const msg = document.getElementById('msg');
const classe = document.getElementById('classe');
const statutWrap = document.getElementById('statutWrap');

classe.addEventListener('change', () => {
  statutWrap.hidden = classe.value !== 'Non élève';
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  msg.className = 'msg';
  if (!form.checkValidity()) {
    msg.textContent = 'Merci de remplir tous les champs.';
    msg.classList.add('err');
    form.reportValidity();
    return;
  }
  if (!window.API_URL || window.API_URL.includes('COLLE_ICI')) {
    msg.textContent = "Les inscriptions ne sont pas encore ouvertes en ligne. Reviens bientôt !";
    msg.classList.add('err');
    return;
  }
  const data = Object.fromEntries(new FormData(form));
  const btn = document.getElementById('submit');
  btn.disabled = true;
  msg.textContent = 'Envoi en cours…';
  try {
    const res = await fetch(window.API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(data)
    });
    const out = await res.json();
    if (!out.ok) throw new Error(out.error || 'Erreur');
    form.reset();
    statutWrap.hidden = true;
    msg.textContent = `Merci ${data.prenom}, ton inscription est enregistrée ! Frais : 5 000 FCFA.`;
    msg.classList.add('ok');
  } catch (err) {
    msg.textContent = "L'envoi a échoué. Vérifie ta connexion et réessaie.";
    msg.classList.add('err');
  } finally {
    btn.disabled = false;
  }
});
