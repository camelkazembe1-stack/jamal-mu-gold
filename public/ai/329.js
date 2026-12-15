(function () {
  "use strict";
  var form = document.getElementById("ai-form");
  var input = document.getElementById("ai-input");
  var send = document.getElementById("ai-send");
  var conversation = document.getElementById("conversation");
  var welcome = document.getElementById("welcome");
  var busy = false;

  function scrollBottom() { conversation.scrollTop = conversation.scrollHeight; }
  function addMessage(text, role, extra) {
    var node = document.createElement("div");
    node.className = "ai-message " + role + (extra ? " " + extra : "");
    node.textContent = text;
    conversation.appendChild(node);
    scrollBottom();
    return node;
  }
  function setBusy(value) {
    busy = value;
    send.disabled = value || !input.value.trim();
    input.disabled = value;
    send.classList.toggle("busy", value);
    send.querySelector("span").textContent = value ? "↻" : "➤";
    send.setAttribute("aria-label", value ? "AI is responding" : "Send message");
  }
  function updateSend() { if (!busy) send.disabled = !input.value.trim(); }
  function resizeInput() {
    input.style.height = "auto";
    input.style.height = Math.min(input.scrollHeight, 180) + "px";
  }
  input.addEventListener("input", function () { resizeInput(); updateSend(); });
  input.addEventListener("keydown", function (event) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      form.requestSubmit();
    }
  });

  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    var message = input.value.trim();
    if (!message || busy) return;
    if (welcome) { welcome.remove(); welcome = null; }
    addMessage(message, "user");
    input.value = "";
    resizeInput();
    setBusy(true);

    var typing = document.createElement("div");
    typing.className = "ai-typing";
    typing.setAttribute("aria-label", "JAMAL AI is thinking");
    typing.innerHTML = "<span></span><span></span><span></span>";
    conversation.appendChild(typing);
    scrollBottom();

    try {
      var response = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: message })
      });
      var data = await response.json().catch(function () { return {}; });
      typing.remove();
      if (!response.ok) throw new Error(data.error || "The AI request could not be completed.");
      addMessage(data.reply || "I couldn't produce a response. Please try again.", "assistant");
    } catch (error) {
      typing.remove();
      addMessage(error && error.message ? error.message : "Unable to reach JAMAL AI. Please try again.", "assistant", "error");
    } finally {
      setBusy(false);
      input.focus();
    }
  });
  input.focus();
})();