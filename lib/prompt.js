const readline = require("readline");
const { COLOR } = require("./colors");

function askText(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });

    rl.question(question, (answer) => {
      rl.close();
      resolve(answer);
    });
  });
}

function selectHost(hosts) {
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    return Promise.resolve({ action: "connect", host: hosts[0] });
  }

  return new Promise((resolve) => {
    let index = 0;
    let closed = false;

    readline.emitKeypressEvents(process.stdin);
    process.stdin.resume();
    process.stdin.setRawMode(true);

    function render() {
      process.stdout.write("\x1b[2J\x1b[0f");
      process.stdout.write(`${COLOR.bold}Tailscale SSH 연결${COLOR.reset}\n`);
      process.stdout.write(`${COLOR.gray}화살표로 이동, Enter로 연결, q로 사용자명 변경, Esc로 돌아가기${COLOR.reset}\n\n`);

      hosts.forEach((host, itemIndex) => {
        const selected = itemIndex === index;
        const checkbox = selected ? `[${COLOR.green}✓${COLOR.reset}]` : "[ ]";
        const status = host.online ? `${COLOR.green}●${COLOR.reset}` : `${COLOR.red}✕${COLOR.reset}`;

        process.stdout.write(`${checkbox}  ${status}   ${host.name}\n`);
      });
    }

    function cleanup(value) {
      if (closed) return;
      closed = true;
      process.stdin.setRawMode(false);
      process.stdin.removeListener("keypress", onKey);
      process.stdin.pause();
      process.stdout.write("\n");
      resolve(value);
    }

    function onKey(str, key) {
      if (key.name === "up") {
        index = (index - 1 + hosts.length) % hosts.length;
        render();
      } else if (key.name === "down") {
        index = (index + 1) % hosts.length;
        render();
      } else if (key.name === "return") {
        cleanup({ action: "connect", host: hosts[index] });
      } else if (key.name === "q") {
        cleanup({ action: "edit", host: hosts[index] });
      } else if (key.name === "escape" || (key.ctrl && key.name === "c")) {
        cleanup({ action: "back" });
      }
    }

    process.stdin.on("keypress", onKey);
    render();
  });
}

module.exports = {
  askText,
  selectHost,
};
