import {RoomSnapshots} from './room-lifecycle.mjs';

export class RoomStore {
  constructor(path) {
    this.snapshots = new RoomSnapshots(path, 'rooms', {busyTimeout:true,synchronousFull:true});
  }

  load() {
    return this.snapshots.load().map(room => {
      for (const member of room.members) {
        member.socketId = null;
        if (!room.state) member.ready = !!member.isBot;
      }
      return room;
    });
  }

  save(room) {
    const snapshot = {
      ...room,
      availableAt: 0,
      animation: null,
      botFailure: null,
      turnDeadline: null,
      members: room.members.map(member => ({ ...member, socketId: null })),
    };
    this.snapshots.save(snapshot);
  }

  delete(code) {
    this.snapshots.delete(code);
  }

  close() {
    this.snapshots.close();
  }
}
