import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildApiGuidePdfDocument } from '../src/utils/apiGuidePdf';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

async function main() {
  const logoPath = path.join(rootDir, 'public', 'assets', 'aistudio', 'test_logo_header_light.png');
  let logo: { dataUrl: string; aspectRatio: number } | null = null;
  try {
    const pngBuffer = await fs.readFile(logoPath);
    logo = {
      dataUrl: `data:image/png;base64,${pngBuffer.toString('base64')}`,
      aspectRatio: 289 / 192,
    };
  } catch {
    logo = null;
  }

  const doc = buildApiGuidePdfDocument(logo);
  const arrayBuffer = doc.output('arraybuffer');
  const pdfBuffer = Buffer.from(arrayBuffer);

  const outDir = path.join(rootDir, 'public', 'downloads');
  await fs.mkdir(outDir, { recursive: true });
  const outPath = path.join(outDir, 'testline-api-guide-for-claude.pdf');
  await fs.writeFile(outPath, pdfBuffer);
  console.log(`Generated ${outPath} (${(pdfBuffer.length / 1024).toFixed(1)} KB)`);
}

main().catch((err) => {
  console.error('Failed to generate API guide PDF:', err);
  process.exit(1);
});
