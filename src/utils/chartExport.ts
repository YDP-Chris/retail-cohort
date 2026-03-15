import html2canvas from 'html2canvas';

export const exportChart = async (svgElement: SVGSVGElement, filename: string): Promise<void> => {
  try {
    // Create a temporary container with proper styling
    const container = document.createElement('div');
    container.style.position = 'absolute';
    container.style.left = '-9999px';
    container.style.top = '-9999px';
    container.style.backgroundColor = 'white';
    container.style.padding = '20px';
    container.style.fontFamily = 'Inter, sans-serif';

    // Clone the SVG
    const svgClone = svgElement.cloneNode(true) as SVGSVGElement;
    svgClone.style.backgroundColor = 'white';

    // Ensure all text elements have proper styling
    const textElements = svgClone.querySelectorAll('text');
    textElements.forEach(text => {
      text.style.fontFamily = 'Inter, sans-serif';
      if (!text.style.fontSize) {
        text.style.fontSize = '12px';
      }
    });

    container.appendChild(svgClone);
    document.body.appendChild(container);

    // Generate canvas
    const canvas = await html2canvas(container, {
      backgroundColor: '#ffffff',
      scale: 2, // Higher resolution
      useCORS: true,
      allowTaint: true,
      logging: false
    });

    // Clean up
    document.body.removeChild(container);

    // Create download link
    const dataURL = canvas.toDataURL('image/png', 1.0);
    const link = document.createElement('a');
    link.href = dataURL;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

  } catch (error) {
    console.error('Export failed:', error);

    // Fallback: try simple SVG serialization
    try {
      const svgData = new XMLSerializer().serializeToString(svgElement);
      const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
      const svgUrl = URL.createObjectURL(svgBlob);

      const link = document.createElement('a');
      link.href = svgUrl;
      link.download = filename.replace('.png', '.svg');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      URL.revokeObjectURL(svgUrl);

      alert('PNG export failed. Downloaded as SVG instead.');
    } catch (svgError) {
      console.error('SVG fallback also failed:', svgError);
      alert('Chart export failed. Please try again.');
    }
  }
};