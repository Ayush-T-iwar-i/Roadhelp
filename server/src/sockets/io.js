let io = null;
export const setIo = (i) => { io = i; };
export const emitToUser = (userId, event, payload) => io?.to(`user:${userId}`).emit(event, payload);
