const socket = io();

const $ = id => document.getElementById(id);

let state = null;

function showError(msg) {
  $("entryError").textContent = msg || "";
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

function enter(data) {
  if (data.error) {
    return showError(data.error);
  }

  $("entry").classList.add("hidden");
  $("game").classList.remove("hidden");

  $("roomLabel").textContent = data.code;

  const url = new URL(location.href);
  url.searchParams.set("room", data.code);

  history.replaceState({}, "", url);

  $("invite").innerHTML =
    `Invite link: <b>${esc(url.href)}</b> <button id="copy">Copy link</button>`;

  $("copy").onclick = async () => {
    try {
      await navigator.clipboard.writeText(url.href);
      $("copy").textContent = "Copied!";
    } catch {
      $("copy").textContent = "Copy failed";
    }
  };
}

$("create").onclick = () => {
  socket.emit(
    "createRoom",
    { name: $("name").value },
    enter
  );
};

$("join").onclick = () => {
  socket.emit(
    "joinRoom",
    {
      name: $("name").value,
      code: $("roomCode").value
    },
    enter
  );
};

$("roomCode").value =
  new URLSearchParams(location.search).get("room") || "";

$("start").onclick = () => {
  socket.emit("startGame", response => {
    if (response && response.error) {
      $("actionMessage").textContent = response.error;
    }
  });
};

socket.on("state", s => {
  state = s;
  render();
});

socket.on("investigation", r => {
  $("actionMessage").textContent =
    `Investigation result: ${r.name} is ${r.result}. Keep this secret!`;
});

function render() {
  if (!state) return;

  const me = state.me;

  $("roomLabel").textContent = state.code;
  $("phase").textContent = state.phase.toUpperCase();

  $("count").textContent =
    `${state.players.length} / ${state.maxPlayers}`;

  $("start").classList.toggle(
    "hidden",
    !(
      state.phase === "lobby" &&
      me.id === state.hostId
    )
  );

  $("start").disabled =
    state.players.length < state.minPlayers ||
    state.players.length > state.maxPlayers;

  $("playerList").innerHTML = state.players.map(p => `
    <div class="player ${p.alive ? "" : "dead"}">
      <span>
        ${esc(p.name)}
        ${p.isHost ? "★" : ""}
        ${p.id === me.id ? "(you)" : ""}
      </span>
      <span class="${p.connected ? "status" : "status offline"}">
        ${
          p.alive
            ? p.connected
              ? "● ONLINE"
              : "○ OFFLINE"
            : "ELIMINATED"
        }
      </span>
    </div>
  `).join("");

  if (me.role) {
    $("roleCard").classList.remove("hidden");
    $("roleName").textContent = me.role;

    const hints = {
      Mafia:
        "Work with the other Mafia players. Choose one living player to eliminate each night.",
      Detective:
        "Each night, investigate one living player to learn whether they are Mafia.",
      Doctor:
        "Each night, protect one living player from the Mafia attack.",
      Villager:
        "Discuss during the day and vote carefully to find the Mafia."
    };

    $("roleHint").textContent = hints[me.role];

    $("teamHint").textContent =
      me.role === "Mafia" && state.mafiaTeammates.length
        ? `Your fellow Mafia: ${state.mafiaTeammates.join(", ")}`
        : "";
  }

  $("actionTitle").textContent =
    state.phase === "lobby"
      ? "Waiting room"
      : state.phase === "night"
      ? "Night phase"
      : state.phase === "day"
      ? "Day phase"
      : "Game finished";

  $("actionText").textContent =
    state.phase === "lobby"
      ? "Share the invite link. The host can start with 2 to 15 players."
      : state.phase === "night"
      ? "Special roles: choose a target below. Villagers should wait for morning."
      : state.phase === "day"
      ? "Discuss with everyone, then cast your vote."
      : "The game has ended.";

  $("targetList").innerHTML = "";

  $("actionMessage").textContent =
    me.alive
      ? ""
      : "You are eliminated. You can watch, but cannot take actions.";

  if (
    me.alive &&
    (state.phase === "night" || state.phase === "day")
  ) {
    const canNight =
      state.phase === "night" &&
      ["Mafia", "Doctor", "Detective"].includes(me.role);

    const canDay = state.phase === "day";

    if (canNight || canDay) {
      state.players
        .filter(p => p.alive && p.id !== me.id)
        .forEach(p => {
          const b = document.createElement("button");

          b.className = "target";

          const name = document.createElement("span");
          name.textContent = p.name;

          const hint = document.createElement("small");
          hint.textContent = canNight
            ? "Select target"
            : "Vote to eliminate";

          b.append(name, hint);

          b.onclick = () => {
            const event = canNight
              ? "nightAction"
              : "dayVote";

            socket.emit(
              event,
              { targetId: p.id },
              response => {
                $("actionMessage").textContent =
                  response && response.error
                    ? response.error
                    : "Your choice has been submitted.";
              }
            );
          };

          $("targetList").appendChild(b);
        });

    } else if (state.phase === "night") {
      $("actionMessage").textContent =
        "You have no night action. Wait for morning.";
    }
  }

  $("log").innerHTML =
    state.log
      .slice()
      .reverse()
      .map(e => `
        <div class="event">
          <time>${new Date(e.at).toLocaleTimeString()}</time>
          ${esc(e.message)}
        </div>
      `)
      .join("");

  if (state.winner) {
    $("winner").classList.remove("hidden");
    $("winner").textContent =
      `${state.winner} win!`;
  } else {
    $("winner").classList.add("hidden");
  }
}
