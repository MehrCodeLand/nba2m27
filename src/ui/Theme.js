export const Theme = {
  fontFamily: "'Trebuchet MS', 'Segoe UI', sans-serif",
  colors: {
    background: 0x070a12,
    panel: 0x121a2b,
    panelEdge: 0x27334a,
    highlight: 0xffb020,
    positive: 0x3ddc84,
    negative: 0xff5a5f
  },
  text: {
    primary: '#f4f6fb',
    muted: '#93a1b8',
    accent: '#ffb020',
    dim: '#5f6b80'
  },
  title(size = 64) {
    return {
      fontFamily: this.fontFamily,
      fontSize: `${size}px`,
      fontStyle: 'bold',
      color: this.text.primary
    };
  },
  body(size = 20, color = this.text.primary) {
    return { fontFamily: this.fontFamily, fontSize: `${size}px`, color };
  },
  strong(size = 22, color = this.text.primary) {
    return {
      fontFamily: this.fontFamily,
      fontSize: `${size}px`,
      fontStyle: 'bold',
      color
    };
  }
};
