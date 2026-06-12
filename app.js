const STORAGE_KEY = "electionVotes";
// Admin password for entering admin panel (change as needed)
const ADMIN_PASSWORD = "council68";
const voterForm = document.getElementById("voter-form");
const signedInInfo = document.getElementById("signed-in-info");
const voteMessage = document.getElementById("vote-message");
const supabaseStatus = document.createElement("p");
const showResultsButton = document.getElementById("show-results");
const resultsPanel = document.getElementById("results-panel");
const voteTableBody = document.getElementById("vote-table-body");
const count2 = document.getElementById("count-2");
const count3 = document.getElementById("count-3");
const count4 = document.getElementById("count-4");

let currentVoter = null;
const votes = [];

function setSupabaseStatus(text, color = "#ffa848") {
  // repurpose this to show messages under voteMessage
  if (!supabaseStatus.parentNode) {
    voteMessage.parentNode.insertBefore(supabaseStatus, voteMessage.nextSibling);
  }
  supabaseStatus.textContent = text;
  supabaseStatus.style.color = color;
  supabaseStatus.style.marginTop = "10px";
}

function saveVotes() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(votes));
}

function loadVotes() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return;

  try {
    const parsed = JSON.parse(saved);
    if (Array.isArray(parsed)) {
      parsed.forEach((vote) => votes.push(vote));
    }
  } catch (error) {
    console.warn("ไม่สามารถโหลดข้อมูลคะแนนเสียงได้:", error);
  }
}

function voteKey(vote) {
  return [vote.firstName, vote.lastName, vote.room, vote.grade, vote.seatNumber, vote.choice, vote.timestamp].join("|");
}


function updateVoterInfo() {
  if (!currentVoter) {
    signedInInfo.classList.add("hidden");
    return;
  }

  signedInInfo.classList.remove("hidden");
  signedInInfo.innerHTML = `
    <p>ลงชื่อแล้ว: <strong>${currentVoter.firstName} ${currentVoter.lastName}</strong></p>
    <p>ชั้น: ${currentVoter.grade} | ห้อง: ${currentVoter.room} | เลขที่: ${currentVoter.seatNumber}</p>
  `;
}

function getVoteCounts() {
  const counts = { 2: 0, 3: 0, 4: 0 };
  votes.forEach((vote) => {
    if (counts[vote.choice] !== undefined) {
      counts[vote.choice] += 1;
    }
  });
  return counts;
}

function renderResults() {
  const counts = getVoteCounts();
  count2.textContent = counts[2];
  count3.textContent = counts[3];
  count4.textContent = counts[4];

  voteTableBody.innerHTML = votes
    .map(
      (vote) => `
      <tr>
        <td>${vote.firstName} ${vote.lastName}</td>
        <td>${vote.grade}</td>
        <td>${vote.room}</td>
        <td>${vote.seatNumber}</td>
        <td>${vote.choice}</td>
      </tr>
    `
    )
    .join("");
}

voterForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const firstName = document.getElementById("firstName").value.trim();
  const lastName = document.getElementById("lastName").value.trim();
  const room = document.getElementById("room").value.trim();
  const grade = document.getElementById("grade").value.trim();
  const seatNumber = document.getElementById("seatNumber").value.trim();

  if (!firstName || !lastName || !room || !grade || !seatNumber) {
    voteMessage.textContent = "กรุณากรอกข้อมูลให้ครบทุกช่องก่อนลงชื่อ";
    voteMessage.style.color = "#f44336";
    return;
  }

  currentVoter = { firstName, lastName, room, grade, seatNumber };
  updateVoterInfo();
  voteMessage.textContent = "ลงชื่อเรียบร้อยแล้ว สามารถเลือกหมายเลขเพื่อลงคะแนนได้";
  voteMessage.style.color = "#ffa848";
});

const voteButtons = document.querySelectorAll(".btn-vote");
voteButtons.forEach((button) => {
  button.addEventListener("click", () => {
    if (!currentVoter) {
      voteMessage.textContent = "ต้องลงชื่อก่อนลงคะแนนเสียง";
      voteMessage.style.color = "#f44336";
      return;
    }

    const choice = button.dataset.candidate;
    const vote = {
      ...currentVoter,
      choice,
      timestamp: new Date().toISOString(),
    };

    votes.push(vote);
    saveVotes();
    voteMessage.textContent = `ลงคะแนนให้หมายเลข ${choice} เรียบร้อยแล้ว`;
    voteMessage.style.color = "#8cff5b";
    currentVoter = null;
    voterForm.reset();
    updateVoterInfo();
    renderResults();
  });
});

const resultsModal = document.getElementById("results-modal");
const resultsClose = document.getElementById("results-close");

showResultsButton.addEventListener("click", () => {
  // open modal and blur background
  resultsModal.classList.remove("hidden");
  document.body.classList.add("blurred");
  renderResults();
});

resultsClose.addEventListener("click", () => {
  resultsModal.classList.add("hidden");
  document.body.classList.remove("blurred");
});

// close modal when clicking outside content
resultsModal.addEventListener("click", (e) => {
  if (e.target === resultsModal) {
    resultsModal.classList.add("hidden");
    document.body.classList.remove("blurred");
  }
});

loadVotes();
updateVoterInfo();
renderResults();
// Admin and local-only flow: bind admin button and modal
const openAdminBtn = document.getElementById("open-admin");
const adminModal = document.getElementById("admin-modal");
const adminPanel = document.getElementById("admin-panel");
const adminLoginBtn = document.getElementById("admin-login-btn");
const adminCancelBtn = document.getElementById("admin-cancel-btn");
const adminPasswordInput = document.getElementById("admin-password");
const adminLoginMessage = document.getElementById("admin-login-message");
const adminLogoutBtn = document.getElementById("admin-logout");
const adminSaveBtn = document.getElementById("admin-save");
const adminCloseBtn = document.getElementById("admin-close");
const adminVoteTable = document.querySelector("#admin-vote-table tbody");

openAdminBtn.addEventListener("click", () => {
  adminPasswordInput.value = "";
  adminLoginMessage.textContent = "";
  adminModal.classList.remove("hidden");
});

adminCancelBtn.addEventListener("click", () => adminModal.classList.add("hidden"));

adminLoginBtn.addEventListener("click", () => {
  const pw = adminPasswordInput.value;
  if (pw === ADMIN_PASSWORD) {
    adminModal.classList.add("hidden");
    renderAdminTable();
    adminPanel.classList.remove("hidden");
  } else {
    adminLoginMessage.textContent = "รหัสผ่านไม่ถูกต้อง";
    adminLoginMessage.style.color = "#f44336";
  }
});

adminLogoutBtn.addEventListener("click", () => adminPanel.classList.add("hidden"));
adminCloseBtn.addEventListener("click", () => adminPanel.classList.add("hidden"));

function renderAdminTable() {
  adminVoteTable.innerHTML = "";
  votes.forEach((vote, idx) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><input data-idx="${idx}" data-field="firstName" value="${escapeHtml(vote.firstName)}" /></td>
      <td><input data-idx="${idx}" data-field="grade" value="${escapeHtml(vote.grade)}" /></td>
      <td><input data-idx="${idx}" data-field="room" value="${escapeHtml(vote.room)}" /></td>
      <td><input data-idx="${idx}" data-field="seatNumber" value="${escapeHtml(vote.seatNumber)}" /></td>
      <td>
        <select data-idx="${idx}" data-field="choice">
          <option value="2" ${vote.choice==2||vote.choice=="2"?"selected":""}>2</option>
          <option value="3" ${vote.choice==3||vote.choice=="3"?"selected":""}>3</option>
          <option value="4" ${vote.choice==4||vote.choice=="4"?"selected":""}>4</option>
        </select>
      </td>
      <td><button class="btn admin-delete" data-idx="${idx}">ลบ</button></td>
    `;
    adminVoteTable.appendChild(tr);
  });

  adminVoteTable.querySelectorAll(".admin-delete").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const idx = Number(e.currentTarget.dataset.idx);
      votes.splice(idx, 1);
      saveVotes();
      renderAdminTable();
      renderResults();
    });
  });

  adminVoteTable.querySelectorAll("input, select").forEach((el) => {
    el.addEventListener("change", (e) => {
      const idx = Number(e.target.dataset.idx);
      const field = e.target.dataset.field;
      votes[idx][field] = e.target.value;
    });
  });
}

adminSaveBtn.addEventListener("click", () => {
  saveVotes();
  renderResults();
  adminPanel.classList.add("hidden");
});

function escapeHtml(str) {
  if (str === undefined || str === null) return "";
  return String(str).replace(/[&<>"']/g, function (s) {
    return ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    })[s];
  });
}
