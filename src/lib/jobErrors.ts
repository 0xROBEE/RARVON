
export class CancelledError extends Error {
  constructor() {
    super('Cancelled.');
  }
}

export class VideoCancelledError extends Error {
  constructor() {
    super('Cancelled.');
  }
}

export class ExportCancelled extends Error {
  constructor() {
    super('Export cancelled.');
  }
}

export class PasswordRequired extends Error {}
