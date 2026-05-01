const { spawn } = require("child_process");

function openSsh(user, address) {
  return new Promise((resolve, reject) => {
    const target = `${user}@${address}`;
    const child = spawn("ssh", [target], {
      stdio: "inherit",
    });

    child.on("error", (error) => {
      reject(new Error(`ssh 실행 실패: ${error.message}`));
    });

    child.on("exit", (code, signal) => {
      if (signal) {
        process.exitCode = 1;
      } else {
        process.exitCode = code || 0;
      }

      resolve();
    });
  });
}

module.exports = {
  openSsh,
};
