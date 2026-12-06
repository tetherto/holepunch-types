declare module 'protomux' {
  // Duck-typed, not node:stream's Duplex — protomux runs over any duplex-like
  // stream (streamx, bare-sidecar's IPC, node:stream).
  export type MuxStream = unknown

  export interface ChannelOpts<T = unknown> {
    protocol: string
    id?: Buffer
    // Optional encoding for a handshake exchanged when the channel is opened.
    // Both sides encode their own value and receive the remote's decoded value.
    handshake?: import('compact-encoding').Codec<T> | null
    // Message types registered up front; same as calling `addMessage` per entry.
    messages?: ReadonlyArray<MessageOpts<unknown> | null>
    // Called when the remote side opens this channel (or we open it and the
    // remote accepts). Errors are caught and forwarded to `stream.destroy`.
    onopen?: (handshake: T, channel: Channel<T>) => void
    // Called when the channel closes. `isRemote` is true when the remote side
    // closed or rejected it. Errors are caught and forwarded to `stream.destroy`.
    onclose?: (isRemote: boolean, channel: Channel<T>) => void
    // Called after `onclose` once all pending message handlers have resolved.
    ondestroy?: (channel: Channel<T>) => void
    // Reject a second channel for the same protocol and id (default true).
    // Set false to queue sessions instead.
    unique?: boolean
    userData?: unknown
  }

  export interface MessageOpts<T> {
    encoding: import('compact-encoding').Codec<T>
    onmessage?: (data: T) => void
    // Auto-batch sends from onmessage handlers; defaults to true.
    autoBatch?: boolean
  }

  export interface Message<T> {
    readonly type: number
    readonly encoding: import('compact-encoding').Codec<T>
    onmessage: (data: T) => void
    send(data: T): void
  }

  export interface Channel<T = unknown> {
    readonly protocol: string
    readonly id: Buffer | null
    readonly userData: unknown
    // The remote side's decoded handshake; null when the channel has no
    // handshake encoding (or before the channel opens).
    readonly handshake: T | null
    readonly opened: boolean
    readonly closed: boolean
    readonly destroyed: boolean
    // Open the channel, sending `handshake` if the channel has an encoding.
    open(handshake?: T): void
    close(): void
    addMessage<M>(opts: MessageOpts<M> | null): Message<M>
    cork(): void
    uncork(): void
  }

  export default class Protomux {
    static from(stream: MuxStream): Protomux
    readonly stream: {
      once(event: 'close', listener: () => void): unknown
      off(event: 'close', listener: () => void): unknown
    }
    createChannel<T = unknown>(opts: ChannelOpts<T>): Channel<T> | null
    pair(opts: { readonly protocol: string; readonly id?: Buffer | null }, notify: () => void): void
    unpair(opts: { readonly protocol: string; readonly id?: Buffer | null }): void
  }
}

declare module 'compact-encoding' {
  export interface State {
    start: number
    end: number
    buffer: Buffer | null
  }

  export interface Encoding<T> {
    preencode(state: State, value: T): void
    encode(state: State, value: T): void
    decode(state: State): T
  }

  export const raw: Encoding<Buffer>
  export const uint: Encoding<number>
  export const fixed32: Encoding<Buffer>

  export function encode<T>(enc: Encoding<T>, value: T): Buffer
  export function decode<T>(enc: Encoding<T>, buffer: Buffer): T
}
