import { create } from 'zustand';

/** 웹소켓 연결 상태. CONNECTING 은 처음 연결하거나 끊긴 뒤 다시 연결하는 중입니다. */
export type SocketStatus = 'DISCONNECTED' | 'CONNECTING' | 'CONNECTED';

type SocketState = {
  status: SocketStatus;
  setStatus: (status: SocketStatus) => void;
};

/** 웹소켓 연결 상태. 값은 api/socket.ts 만 바꿉니다. */
export const useSocketStore = create<SocketState>()(set => ({
  status: 'DISCONNECTED',
  setStatus: status => set({ status }),
}));
