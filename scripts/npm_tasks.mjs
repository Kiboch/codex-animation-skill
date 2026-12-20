import { spawnSync } from "node:child_process";
import process from "node:process";

const task = process.argv[2] ?? "all";
const isWindows = process.platform === "win32";
const pythonCandidates = isWindows
  ? (process.env.VIRTUAL_ENV
      ? [{ command: "python", prefix: [] }, { command: "py", prefix: ["-3"] }]
      : [{ command: "py", prefix: ["-3"] }, { command: "python", prefix: [] }])
  : [{ command: "python3", prefix: [] }, { command: "python", prefix: [] }];
function run(command, args) {
  const result = spawnSync(command, args, { stdio: "inherit", shell: false });
  if (result.error?.code === "ENOENT") return { missing: true };
  if (result.error) throw result.error;
  return { code: result.status ?? 1 };
}

function runPython(args) {
  for (const candidate of pythonCandidates) {
    const result = run(candidate.command, [...candidate.prefix, ...args]);
    if (!result.missing) return result.code;
  }
  console.error("Python 3 was not found. Install Python 3 and add it to PATH.");
  return 127;
}

const tasks = {
  validate: () => runPython(["scripts/validate_skill.py"]),
  test: () => runPython(["-m", "pytest"]),
  environment: () => runPython(["scripts/check_environment.py"]),
  all: () => {
    let code = runPython(["scripts/validate_skill.py"]);
    if (code !== 0) return code;
    code = runPython(["-m", "pytest"]);
    if (code !== 0) return code;
    return runPython(["scripts/check_environment.py"]);
  }
};

if (!Object.hasOwn(tasks, task)) {
  console.error(`Unknown task: ${task}. Use validate, test, environment, or all.`);
  process.exit(2);
}
process.exit(tasks[task]());
