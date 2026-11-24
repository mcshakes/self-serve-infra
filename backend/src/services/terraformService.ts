
import { spawn } from 'child_process';
import path from 'path';

export async function getVersion(): Promise<string> {
  const out = await runTerraformCommand(["version", "-json"], process.cwd());
  return JSON.parse(out).terraform_version;
};

function runTerraformCommand(args: string[], cwd:string): Promise<string> {
  return new Promise((resolve, reject) => {
    const tf = spawn("terraform", args, { cwd });

    console.log("ARGS", args)
    console.log("cwd", cwd)

    let output = ""
    let stderrData = "";

    tf.stdout.on("data", (chunk) => {
      output += chunk.toString()
    });

    tf.stderr.on("data", (chunk) => {
      stderrData += chunk.toString();
    });

     tf.on("error", reject);

    tf.on("close", (code) => {
      if (code === 0) {
        resolve(output);
      } else {
        reject(new Error(`Terraform failed (exit ${code}): ${stderrData}`))
      }
    });
  })
}


// let terraformDir = path.resolve(import.meta.dirname, "../../../terraform")
// console.log("Validate?", await runTerraformCommand(["validate"], terraformDir))
