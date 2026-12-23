#!/usr/bin/env bash
# REQ-283. Executar no Git Bash com o laboratório local e a fixture da T-125.
set -euo pipefail
lab=http://localhost:3000/lab
patch_config() {
  curl -fsS -X PATCH "$lab/config" -H 'Content-Type: application/json' -d "$1" >/dev/null
}
original=$(curl -fsS "$lab/config" | node -e '
  const {maxPlayers,aiSimulationMaxRuns,aiSimulationMaxRounds} =
    JSON.parse(require("node:fs").readFileSync(0,"utf8")).values
  if (![maxPlayers,aiSimulationMaxRuns,aiSimulationMaxRounds].every(Number.isInteger))
    throw Error("Configuração do laboratório incompleta")
  console.log(JSON.stringify({maxPlayers,aiSimulationMaxRuns,aiSimulationMaxRounds}))
')
echo "Configuração inicial $original"
restore_config() {
  patch_config "$original" || { echo "Falha ao restaurar $original" >&2; exit 1; }
  echo "Configuração restaurada."
}
trap restore_config EXIT
patch_config '{"maxPlayers":6,"aiSimulationMaxRuns":100,"aiSimulationMaxRounds":300}'
curl -fsS "$lab/ai-simulations" -H 'Content-Type: application/json' \
  -d '{"dimensionCardId":"fixture.test-dimension","aiCount":6,"runs":100,"seed":42}' \
  -w '\n%{http_code} %{time_total}' | node -e '
  const output = require("node:fs").readFileSync(0,"utf8")
  const split = output.lastIndexOf("\n")
  const report = JSON.parse(output.slice(0,split))
  const [status,seconds] = output.slice(split+1).split(" ")
  console.log("HTTP",status,"|",seconds,"s |",report.runs.length,"execuções | teto",report.maxRounds)
  if (status !== "200" || report.maxRounds !== 300 || report.runs.length !== 100 ||
      report.request.aiCount !== 6 || report.request.seed !== 42 || !(Number(seconds) <= 68.2))
    process.exitCode = 1
'
