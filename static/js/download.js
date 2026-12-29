// =========================
// OPL Download Handler
// =========================

// Shows a button as working until its download is ready
async function withBusy(button, download, ...details) {
    if (button.getAttribute('aria-busy') === 'true') return;
    button.setAttribute('aria-busy', 'true');
    try {
        // Let the busy look appear before building the PDF ties up the page
        await new Promise(resolve => setTimeout(resolve, 50));
        await download(...details);
    } catch (error) {
        console.error(error);
        alert('The download did not work. Check your connection and try again.');
    } finally {
        button.removeAttribute('aria-busy');
    }
}

// The PDF library is large, so it is only fetched for the first PDF
let jsPDFLoading = null;
function loadJsPDF() {
    jsPDFLoading ??= new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
        script.onload = resolve;
        script.onerror = () => {
            jsPDFLoading = null; // so the next press tries again
            script.remove();
            reject(new Error('Failed to load jsPDF'));
        };
        document.head.append(script);
    });
    return jsPDFLoading;
}

// Fetch helper
async function fetchText(path) {
    const res = await fetch(path);
    if (!res.ok) throw new Error(`Failed to fetch ${path}`);
    return res.text();
}

// =========================
// COMPONENT DOWNLOAD (PDF)
// =========================
async function downloadOPLMarkdown(version, isNAI = false) {
    const mdFilename = isNAI
        ? `v${version}-nai.md`
        : `v${version}.md`;

    const pdfFilename = isNAI
        ? `v${version}-nai.pdf`
        : `v${version}.pdf`;

    const [text] = await Promise.all([
        fetchText(`/downloads/opl/${mdFilename}`),
        loadJsPDF()
    ]);

    generatePDF(text, pdfFilename, version, isNAI);
}

// =========================
// ASSEMBLED DOWNLOAD (MD)
// =========================
async function downloadOPLBundle(version, isNAI = false) {
    const oplFilename = isNAI
        ? `v${version}-nai.md`
        : `v${version}.md`;

    const mdFilename = isNAI
        ? `v${version}-nai+tua.md`
        : `v${version}+tua.md`;

    const [oplText, tuaText] = await Promise.all([
        fetchText(`/downloads/opl/${oplFilename}`),
        fetchText('/downloads/TUA.md')
    ]);

    const assembled = [
        oplText.trim(),
        '',
        '---',
        '',
        'Start of TUA',
        '',
        tuaText.trim()
    ].join('\n');

    triggerDownload(
        assembled,
        mdFilename,
        'text/markdown'
    );
}

// =========================
// PDF GENERATOR
// =========================
function generatePDF(content, filename, version, isNAI) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: 'pt', format: 'letter' });

    const margin = 72;
    const pageWidth = doc.internal.pageSize.getWidth() - margin * 2;
    const pageHeight = doc.internal.pageSize.getHeight();
    const lineHeight = 13;
    let y = margin;

    // Title
    doc.setFont('arial', 'bold');
    doc.setFontSize(14);

    const title = isNAI
        ? `Open Pixel License v${version} - No-AI Variant`
        : `Open Pixel License v${version}`;

    doc.text(title, margin, y);
    y += lineHeight * 2;

    if (isNAI) {
        doc.setFontSize(10);
        doc.text('[ NO-AI VARIANT - AI USE PROHIBITED ]', margin, y);
        y += lineHeight * 2;
    }

    // Body
    doc.setFont('arial', 'normal');
    doc.setFontSize(9.5);

    const plain = markdownToPlain(content);
    const lines = plain.split('\n');

    lines.forEach(line => {
        const wrapped = doc.splitTextToSize(line || ' ', pageWidth);

        wrapped.forEach(wline => {
            if (y > pageHeight - margin) {
                doc.addPage();
                y = margin;
            }

            if (line.startsWith('# ')) {
                doc.setFont('arial', 'bold');
                doc.setFontSize(11);
            } else if (line.startsWith('## ')) {
                doc.setFont('arial', 'bold');
                doc.setFontSize(10);
            } else {
                doc.setFont('arial', 'normal');
                doc.setFontSize(9.5);
            }

            doc.text(wline, margin, y);
            y += lineHeight;
        });

        if (line.startsWith('#') || line === '---') {
            y += lineHeight * 0.5;
        }
    });

    // Footer
    const pageCount = doc.internal.getNumberOfPages();

    for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFont('arial', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(120);

        doc.text(
            `Open Pixel License v${version} - pixel20012.github.io/opl/ - Page ${i} of ${pageCount}`,
            margin,
            pageHeight - 36
        );

        doc.setTextColor(0);
    }

    doc.save(filename);
}

// =========================
// MARKDOWN CLEANER
// =========================
function markdownToPlain(md) {
    return md
        .replace(/\*\*(.+?)\*\*/g, '$1')
        .replace(/\*(.+?)\*/g, '$1')
        .replace(/^[-*]\s+/gm, '  • ')
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .replace(/^> /gm, '    ')
        .replace(/`{1,3}[^`]*`{1,3}/g, '')
        .replace(/^---$/gm, '─'.repeat(72))
        .trim();
}

// =========================
// DOWNLOAD TRIGGER
// =========================
function triggerDownload(content, filename, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = filename;

    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    // iPhones need the file to stay around for a moment
    setTimeout(() => URL.revokeObjectURL(url), 30000);
}
