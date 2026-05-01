#!/usr/bin/env node

const readline = require("readline");
const { getTailscaleSummary } = require("../lib/tailscale");
const { showHelp, showMainStatus, showError } = require("../lib/ui");
const { COLOR } = require("../lib/colors");
const { selectHost, askText } = require("../lib/prompt");
const { getSavedUser, saveHostUser } = require("../lib/config");
const { openSsh } = require("../lib/ssh");
const { updateTailscale } = require("../lib/update");
const { setupCommand } = require("../lib/setup");

const PROMPT = `${COLOR.bold}${COLOR.crimson}tail-cli${COLOR.reset} ${COLOR.bold}${COLOR.white}>${COLOR.reset} `;

async function main() {
  const args = process.argv.slice(2);
  const command = normalizeCommand(args[0]);

  if (command === "help") {
    showHelp();
    return;
  }

  if (command === "connect") {
    await connectFlow();
    return;
  }

  if (command === "update") {
    await updateFlow();
    return;
  }

  if (command === "setup") {
    setupFlow();
    return;
  }

  await interactiveFlow();
}

function normalizeCommand(value) {
  if (!value) return "";
  return value.replace(/^\//, "").toLowerCase();
}

async function interactiveFlow(skipInitialStatus) {
  let showStatus = !skipInitialStatus;

  while (true) {
    process.stdin.resume();

    if (showStatus) {
      await printMainStatus();
    }

    const line = await readCommand();
    const command = normalizeCommand(line.trim());

    try {
      if (!command || command === "status") {
        showStatus = true;
      } else if (command === "connect") {
        const result = await connectFlow();
        if (result === "back") {
          showStatus = true;
          continue;
        }

        return;
      } else if (command === "update") {
        await updateFlow();
        showStatus = true;
      } else if (command === "setup") {
        setupFlow();
        showStatus = false;
      } else if (command === "help") {
        showHelp();
        showStatus = false;
      } else if (command === "exit" || command === "quit") {
        return;
      } else {
        showError("알 수 없는 명령입니다. /help 를 입력해보세요.");
        showStatus = false;
      }
    } catch (error) {
      showError(error.message);
      showStatus = false;
    }
  }
}

function readCommand() {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      completer: completeCommand,
    });

    rl.question(PROMPT, (line) => {
      rl.close();
      resolve(line);
    });
  });
}

function completeCommand(line) {
  const commands = [
    "/status",
    "/connect",
    "/update",
    "/help",
    "/exit",
    "status",
    "connect",
    "update",
    "setup",
    "help",
    "exit",
  ];
  const hits = commands.filter((command) => command.startsWith(line));
  return [hits.length ? hits : commands, line];
}

async function printMainStatus() {
  const summary = await getTailscaleSummary();
  showMainStatus(summary);
}

async function connectFlow() {
  const summary = await getTailscaleSummary();
  const hosts = summary.hosts;

  if (summary.statusError) {
    showError(summary.statusError);
    process.exitCode = 1;
    return;
  }

  if (!hosts.length) {
    showError("연결할 수 있는 Tailscale 기기를 찾지 못했습니다.");
    process.exitCode = 1;
    return;
  }

  while (true) {
    const selection = await selectHost(hosts);
    if (!selection || selection.action === "back") {
      return "back";
    }

    const host = selection.host;
    if (!host) return "back";

    if (selection.action === "edit") {
      await updateHostUser(host);
      continue;
    }

    let user = getSavedUser(host);
    if (!user) {
      user = await updateHostUser(host);

      if (!user) {
        showError("사용자명이 없어 SSH 연결을 시작할 수 없습니다.");
        process.exitCode = 1;
        return "error";
      }
    }

    const address = host.address;
    if (!address) {
      showError(`${host.name}의 Tailscale 주소를 찾지 못했습니다.`);
      process.exitCode = 1;
      return "error";
    }

    await openSsh(user, address);
    return "connected";
  }
}

async function updateFlow() {
  process.stdout.write(`${COLOR.yellow}Tailscale 업데이트를 시작합니다...${COLOR.reset}\n`);
  await updateTailscale();
  process.stdout.write(`${COLOR.green}Tailscale 업데이트가 완료되었습니다.${COLOR.reset}\n`);
}

function setupFlow() {
  const result = setupCommand();
  process.stdout.write(`${COLOR.green}tail-cli 설치 완료:${COLOR.reset} ${result.target}\n`);

  if (!result.pathReady) {
    process.stdout.write(`${COLOR.yellow}PATH에 ${result.binDir}가 없습니다.${COLOR.reset}\n`);
    process.stdout.write("아래 줄을 ~/.bashrc 또는 ~/.zshrc에 추가한 뒤 터미널을 다시 열어주세요.\n\n");
    process.stdout.write(`export PATH="$HOME/.local/bin:$PATH"\n`);
  }
}

async function updateHostUser(host) {
  const current = getSavedUser(host);
  const suffix = current ? `현재: ${current}` : "새 등록";
  const user = (await askText(`${host.name} SSH 사용자명 (${suffix}): `)).trim();

  if (user) {
    saveHostUser(host, user);
  }

  return user;
}

main().catch((error) => {
  showError(error.message);
  process.exitCode = 1;
});
