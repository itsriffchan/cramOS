import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import Ajv2020 from 'ajv/dist/2020.js';
import standaloneCode from 'ajv/dist/standalone/index.js';
import { projectRoot } from './content-files';

const ajv = new Ajv2020({ strict: true, allErrors: true, code: { source: true, esm: true } });
const names = ['common', 'subject', 'reviewer', 'question-bank', 'study-definition', 'manifest', 'attempt'];
for (const name of names) ajv.addSchema(JSON.parse(await readFile(path.join(projectRoot, `schemas/${name}.schema.json`), 'utf8')));
const destination = path.join(projectRoot, 'src/content/generated');
await mkdir(destination, { recursive: true });
for (const name of names.filter(name => name !== 'common')) {
  const validator = ajv.getSchema(`https://cramos.invalid/schemas/v1/${name}.schema.json`);
  if (!validator) throw new Error(`Missing schema: ${name}`);
  let code = standaloneCode(ajv, validator);
  // Ajv emits CJS references for a few small runtime helpers, even with ESM exports.
  // Convert only its fixed, local runtime-helper imports; no runtime compilation/eval.
  const imports = new Map<string, string>();
  code = code.replace(/require\("(ajv\/dist\/runtime\/[a-z0-9_-]+)"\)\.default/g, (_, module: string) => {
    let identifier = imports.get(module);
    if (!identifier) { identifier = `runtime${imports.size}`; imports.set(module, identifier); }
    return `(${identifier}.default ?? ${identifier})`;
  });
  if (/\brequire\(/.test(code)) throw new Error(`${name}: unsupported standalone runtime import.`);
  const header = [...imports].map(([module, identifier]) => `import ${identifier} from '${module}.js';`).join('\n');
  await writeFile(path.join(destination, `${name}.schema-validator.js`), `// Generated; edit schemas/ and rerun npm run generate:validators.\n${header}\n${code}\n`);
}
console.log('Generated six standalone browser validators; Ajv compiler stays build-only.');
