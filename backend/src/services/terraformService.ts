
import { spawn } from 'child_process';
import path from "node:path";
import { mkdir, cp, writeFile } from "node:fs/promises";
import type { Environment } from "../models/Environment.ts";

const RUNTIME_DIR = path.resolve(
  import.meta.dirname,
  "../../../terraform-runtime/environments"
);

const TEMPLATE_DIR = path.resolve(
  import.meta.dirname,
  "../../../terraform"
);

export async function getVersion(): Promise<string> {
  const out = await runTerraformCommand(["version", "-json"], process.cwd());
  return JSON.parse(out).terraform_version;
};

export async function runTerraformCommand(args: string[], cwd:string): Promise<string> {
  return new Promise((resolve, reject) => {
    const tf = spawn("terraform", args, { cwd });

    // console.log("ARGS", args)
    // console.log("cwd", cwd)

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

export async function prepareWorkspace( env: Environment ): Promise<string> {

  const envDir = path.join(RUNTIME_DIR, env.uuid);

  await mkdir(RUNTIME_DIR, { recursive: true });
  await mkdir(envDir);

  await copyDirectory(TEMPLATE_DIR, envDir);
  await writeTerraformVars(env, envDir);

  return envDir;
}


async function copyDirectory(src: string, dest: string): Promise<void> {

  const ignoredItems = new Set([
    ".terraform",
    ".git",
    "crash.log",
    "tfplan"
  ]);

  try {
    await cp(src, dest, {
      recursive: true,
      filter: (src: string) => {
        const name = path.basename(src);

        return !ignoredItems.has(name)
          && !name.includes(".tfstate")
          && !name.endsWith(".tfvars")
          && !name.endsWith(".tfvars.json")
          && !name.endsWith(".tfplan");
      }
    });

    console.log('Directory copied successfully');
  } catch (err) {
    console.log('Error copying directory: ', err);
    throw err;
  }
}

async function writeTerraformVars(
  env: Environment,
  envDir: string
): Promise<void> {

  const variables = {
    aws_region: env.region,
    instance_type: env.instanceType,
    instance_count: env.instanceCount,
    environment_name: env.name,
    ami_id: "placeholder"
  };

  await writeFile(
    path.join(envDir, "terraform.tfvars.json"),
    JSON.stringify(variables, null, 2),
    "utf8");
  console.log(
    "HELLOWOOOOO -> Terraform variables written to:",
    path.join(envDir, "terraform.tfvars.json")
  );
}

// let terraformDir = path.resolve(import.meta.dirname, "../../../terraform")
// console.log("Validate?", await runTerraformCommand(["validate"], terraformDir))
