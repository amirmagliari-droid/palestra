// Se la scena 3D fallisce (memoria, contesto grafico perso…) mostra il disegno al suo posto: l'app non si blocca mai.
import { Component, type ReactNode } from 'react';
import { disattiva3D } from './supporto';

export class Protezione3D extends Component<{ ripiego: ReactNode; children: ReactNode }, { guasto: boolean }> {
  state = { guasto: false };
  static getDerivedStateFromError() { return { guasto: true }; }
  componentDidCatch() { disattiva3D(); }
  render() { return this.state.guasto ? this.props.ripiego : this.props.children; }
}
