/* ---------- UTILS ---------- */
const $ = q => document.querySelector(q);
const storage = window.localStorage;
const LS_KEY = 'tontineGroups';

// ---------- MODEL ----------
let groups = JSON.parse(storage.getItem(LS_KEY) || '[]');

// ---------- DOM ----------
const form      = $('#groupForm');
const listEl    = $('#groupList');
const addPartBtn= $('#addParticipant');

addPartBtn.addEventListener('click', () => {
  const div = document.createElement('div');
  div.className = 'participantLine';
  div.innerHTML = `<input type="text" placeholder="Nom" required>
                   <input type="tel" placeholder="Téléphone">`;
  $('#participants').appendChild(div);
});

form.addEventListener('submit', e => {
  e.preventDefault();
  const group = {
    id: Date.now(),
    nom: $('#nomGroupe').value,
    montantTotal: parseInt($('#montantTotal').value),
    debut: $('#debut').value,
    fin: $('#fin').value,
    periode: $('#periode').value,
    participants: [...$('#participants').querySelectorAll('.participantLine')].map(line => ({
      nom: line.querySelector('input[type=text]').value,
      tel: line.querySelector('input[type=tel]').value
    })),
    payments: [],
    tourActuel: 0,
    amountPerCell: 0,
    receivedList: []   // <-- liste des bénéficiaires
  };

  // on fige le montant par case UNE SEULE FOIS
  const nbPeriods = group.periode === 'day'
    ? dayDiff(group.debut, group.fin) + 1
    : monthDiff(group.debut, group.fin) + 1;
  const totalPerPeriod = group.montantTotal / nbPeriods;
  const parParticipant = totalPerPeriod / group.participants.length;
  group.amountPerCell = Math.round(parParticipant / 500) * 500;

  groups.push(group);
  save();
  form.reset();
  renderList();
});

function save() {
  storage.setItem(LS_KEY, JSON.stringify(groups));
}

function renderList() {
  listEl.innerHTML = '';
  groups.forEach(g => {
    const li = document.createElement('li');
    li.innerHTML = `
      <div>
        <strong>${g.nom}</strong><br>
        ${g.montantTotal} FCFA • ${g.participants.length} participants<br>
        <div class="bar"><div style="width:${progress(g)}%"></div></div>
      </div>
      <button onclick="viewGroup(${g.id})">Voir</button>
    `;
    listEl.appendChild(li);
  });
}

function progress(g) {
  const sum = g.payments.reduce((s,p) => s + p.amount, 0);
  return Math.round((sum / g.montantTotal) * 100);
}

function viewGroup(id) {
  location.href = `detail.html?id=${id}`;
}

// ---------- INIT ----------
renderList();

/* ---------- UTILS ---------- */
function dayDiff(d1,d2) { return Math.floor((new Date(d2) - new Date(d1)) / 86400000); }
function monthDiff(d1,d2) {
  const dt1 = new Date(d1), dt2 = new Date(d2);
  return (dt2.getFullYear() - dt1.getFullYear()) * 12 + dt2.getMonth() - dt1.getMonth();
}