/* ---------- UTILS ---------- */
const $ = q => document.querySelector(q);
const params = new URLSearchParams(location.search);
const groupId = parseInt(params.get('id'));
const storage = window.localStorage;
const LS_KEY = 'tontineGroups';
let groups = JSON.parse(storage.getItem(LS_KEY) || '[]');
let g = groups.find(gr => gr.id === groupId);
if (!g) { alert('Groupe introuvable'); location.href = 'index.html'; }

/* ---------- HEADER ---------- */
$('#groupeNom').textContent = g.nom;
$('#total').textContent = g.montantTotal;
refreshResume();

/* ---------- TABLEAU ---------- */
buildTable();

function buildTable() {
  const cellAmount = g.amountPerCell || 0;   // montant figé
  const headers = buildHeaders();
  const grid = [];
  g.participants.forEach(p => {
    const line = { participant: p, cells: [] };
    headers.forEach(h => {
      const pay = g.payments.find(py => py.participant === p.nom && py.date === h.iso);
      line.cells.push({ iso: h.iso, paid: !!pay, amount: cellAmount });
    });
    grid.push(line);
  });

  let html = '<table><thead><tr><th>Participant</th>';
  headers.forEach(h => html += `<th>${h.label}</th>`);
  html += '</tr></thead><tbody>';
  grid.forEach(l => {
    html += `<tr><td>${l.participant.nom}</td>`;
    l.cells.forEach(c => {
      const checked = c.paid ? 'checked' : '';
      html += `<td>
                 <label class="checkLabel">
                   <input type="checkbox" data-part="${l.participant.nom}" data-date="${c.iso}" ${checked}>
                   <span class="cellValue">${c.amount.toLocaleString()} F</span>
                 </label>
               </td>`;
    });
    html += '</tr>';
  });
  html += '</tbody></table>';
  $('#tableWrap').innerHTML = html;

  $('#tableWrap').addEventListener('change', e => {
    if (e.target.type === 'checkbox') {
      const part = e.target.dataset.part;
      const date = e.target.dataset.date;
      const amount = g.amountPerCell;
      if (e.target.checked) {
        g.payments.push({participant: part, amount, date});
      } else {
        g.payments = g.payments.filter(py => !(py.participant === part && py.date === date));
      }
      save(); refreshResume(); checkTotalReached();
    }
  });
}

function buildHeaders() {
  const arr = [];
  let current = new Date(g.debut);
  const fin = new Date(g.fin);
  const unit = g.periode === 'day' ? 'date' : 'month';
  while (current <= fin) {
    arr.push({
      iso: current.toISOString().slice(0,10),
      label: unit === 'date'
        ? current.toLocaleDateString()
        : current.toLocaleDateString(undefined,{month:'short', year:'numeric'})
    });
    unit === 'date' ? current.setDate(current.getDate() + 1)
                    : current.setMonth(current.getMonth() + 1);
  }
  return arr;
}

/* ---------- BENEFICIAIRE / RECEVOIR ---------- */
$('#benef').innerHTML = g.participants.map((p,idx) =>
  `<option value="${idx}" ${idx===(g.tourActuel||0)?'selected':''}>${p.nom}</option>`).join('');

$('#btnRecu').onclick = () => {
  const idx = parseInt($('#benef').value);
  const nom = g.participants[idx].nom;

  // 1. on ajoute le bénéficiaire à la liste
  if (!g.receivedList) g.receivedList = [];
  g.receivedList.push(nom);

  // 2. remise à zéro des paiements
  g.payments   = [];
  g.tourActuel = (idx + 1) % g.participants.length;

  // 3. sauvegarde + redirection
  save();
  location.href = `succes.html?id=${groupId}`;
};

/* ---------- ACTIONS ---------- */
$('#btnReset').onclick = () => {
  if (!confirm('Réinitialiser tous les paiements ?')) return;

  g.payments    = [];
  g.tourActuel  = 0;
  g.receivedList = [];   // ← on vide la liste

  save();
  location.href = `reset.html?id=${groupId}`;
};
$('#btnSupp').onclick = () => {
  if (confirm('Supprimer définitivement ce groupe ?')) {
    groups = groups.filter(gr => gr.id !== groupId);
    storage.setItem(LS_KEY, JSON.stringify(groups));
    location.href = 'index.html';
  }
};

/* ---------- EXPORT CSV ---------- */
$('#btnCsv').onclick = () => {
  const headers = buildHeaders();
  let csv = 'Participant,Période,MontantVersé,Date\n'; // UTF-8 avec BOM pour Excel
  g.participants.forEach(p => {
    headers.forEach(h => {
      const pay = g.payments.find(py => py.participant === p.nom && py.date === h.iso);
      csv += `${p.nom},${h.label},${pay ? pay.amount : 0},${h.iso}\n`;
    });
  });

  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' }); // BOM pour Excel
  const url  = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `Tontine_${g.nom.replace(/[^a-z0-9]/gi, '_')}_${new Date().toISOString().slice(0, 10)}.csv`;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

/* ---------- UTILS ---------- */
function refreshResume() {
  const sum = g.payments.reduce((s,p)=>s+p.amount,0);
  $('#epargne').textContent = sum;
  $('#pourcent').textContent = Math.round((sum / g.montantTotal)*100);
  $('#barInt').style.width = Math.round((sum / g.montantTotal)*100) + '%';
}
function renderReceivedList() {
  const list = g.receivedList || [];
  $('#receivedList').innerHTML = list.map(nom => `<li>${nom}</li>`).join('');
}
renderReceivedList();
function save() {
  storage.setItem(LS_KEY, JSON.stringify(groups));
}
function dayDiff(d1,d2) { return Math.floor((new Date(d2) - new Date(d1)) / 86400000); }
function monthDiff(d1,d2) {
  const dt1 = new Date(d1), dt2 = new Date(d2);
  return (dt2.getFullYear() - dt1.getFullYear()) * 12 + dt2.getMonth() - dt1.getMonth();
}
function checkTotalReached() {
  const totalCoche = g.payments.reduce((s,p)=>s+p.amount,0);
  const ok = totalCoche === g.montantTotal;
  $('#btnRecu').disabled = !ok;
  $('#msgTotal').textContent = ok
    ? '✅ Montant total atteint, vous pouvez valider le tour.'
    : `❌ Il manque ${g.montantTotal - totalCoche} FCFA pour atteindre le montant total.`;
}