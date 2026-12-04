// Controla o marcador e os puxões visuais da corda.
window.Rope = {
  position: 0,
  move(direction, strength) {
    this.position = Math.max(-4, Math.min(4, this.position + direction * strength));
    const offset = this.position * 7.2;
    document.getElementById('rope').style.transform = `translateX(${offset}px)`;
    document.getElementById('ropeMarker').style.left = `calc(50% + ${offset}px)`;
    document.getElementById('arena').classList.toggle('lean-a', this.position < 0);
    document.getElementById('arena').classList.toggle('lean-b', this.position > 0);
    return this.position;
  },
  reset() {
    this.position = 0;
    document.getElementById('rope').style.transform = 'translateX(0)';
    document.getElementById('ropeMarker').style.left = '50%';
    document.getElementById('arena').classList.remove('lean-a', 'lean-b');
  }
};
