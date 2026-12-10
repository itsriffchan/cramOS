import { assertValid, loadValidatedContent } from './content-files';

try {
  const result = await loadValidatedContent();
  assertValid(result);
  console.log(`Valid content: ${result.entries.length} documents; schemas, IDs, references, Markdown and media checked.`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
