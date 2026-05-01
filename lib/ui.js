const { COLOR } = require("./colors");

function showHelp() {
  process.stdout.write("\n");
  process.stdout.write(`${COLOR.bold}Commands${COLOR.reset}\n`);
  process.stdout.write(`  /status   현재 Tailscale 상태 새로고침\n`);
  process.stdout.write(`  /connect  기기를 선택해서 SSH 연결\n`);
  process.stdout.write(`  /update   Tailscale 업데이트\n`);
  process.stdout.write(`  /setup    tail-cli 명령 설치\n`);
  process.stdout.write(`  /help     도움말\n`);
  process.stdout.write(`  /exit     종료\n\n`);
}

function showMainStatus(summary) {
  const version = summary.version || "unknown";
  const online = summary.statusError ? "unavailable" : `${summary.onlineCount}/${summary.totalCount}`;
  const line = "---------------------------------------------------";

  process.stdout.write("\x1b[2J\x1b[0f");
  process.stdout.write(`${COLOR.bold}${COLOR.crimson}Tailscale${COLOR.reset}\n`);
  process.stdout.write(`${COLOR.white}${line}${COLOR.reset}\n`);
  process.stdout.write(
    `  ${COLOR.crimson}version${COLOR.reset}${COLOR.white} : ${version}    | ${COLOR.reset}` +
      `${COLOR.green}online${COLOR.reset}${COLOR.white} : ${online}${COLOR.reset}\n`
  );
  process.stdout.write(`${COLOR.white}${line}${COLOR.reset}\n\n`);

  if (summary.statusError) {
    process.stdout.write(`${COLOR.yellow}status:${COLOR.reset} ${summary.statusError}\n\n`);
  }
}

function showError(message) {
  process.stderr.write(`${COLOR.red}error:${COLOR.reset} ${message}\n`);
}

module.exports = {
  showHelp,
  showMainStatus,
  showError,
};
