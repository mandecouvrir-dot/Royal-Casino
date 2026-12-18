import React from 'react';
import { CasinoWebGL3D, Seat3DInfo } from './CasinoWebGL3D';

interface CasinoRoom3DProps {
  children: React.ReactNode;
  seats?: Seat3DInfo[];
}

export const CasinoRoom3D: React.FC<CasinoRoom3DProps> = ({ children, seats }) => {
  return (
    <div className="casino-3d-room">
      <CasinoWebGL3D seats={seats} />
      <div className="stage-3d">
        <div className="table-3d" style={{ position: 'relative', zIndex: 1 }}>
          {children}
        </div>
      </div>
    </div>
  );
};
