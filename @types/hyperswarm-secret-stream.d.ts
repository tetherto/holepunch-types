// Types for `@hyperswarm/secret-stream` (the `NoiseSecretStream` hyperswarm
// hands out for every peer connection). The runtime class extends streamx's
// Duplex; it is typed here as a node:stream Duplex, which is how consumers
// pipe and destroy it.
declare module '@hyperswarm/secret-stream' {
  import type { Duplex } from 'node:stream'

  export interface KeyPair {
    publicKey: Buffer
    secretKey: Buffer
  }

  // A Noise handshake performed elsewhere, resumed here instead of running a
  // fresh one.
  export interface Handshake {
    tx: Buffer
    rx: Buffer
    hash: Buffer
    publicKey: Buffer
    remotePublicKey: Buffer
  }

  export interface SecretStreamOptions {
    // Noise pattern, defaults to 'XX'.
    pattern?: string
    remotePublicKey?: Uint8Array | null
    // A keypair, or a promise for one; the stream waits for the promise.
    keyPair?: KeyPair | Promise<KeyPair> | null
    handshake?: Handshake | null
    // Set false (advanced) to disable the unordered `send` API.
    enableSend?: boolean
    // Heartbeat interval in ms; 0 disables it.
    keepAlive?: number
    // Set false to construct without starting; call `start()` later.
    autoStart?: boolean
    // Initial data, delivered as if it arrived on the raw stream.
    data?: Buffer
    ended?: boolean
    filterZeroByteMessages?: boolean
  }

  export default class NoiseSecretStream extends Duplex {
    constructor(isInitiator: boolean, rawStream?: Duplex | null, opts?: SecretStreamOptions)
    readonly isInitiator: boolean
    // Local public key; set once the stream starts.
    readonly publicKey: Buffer
    // Remote public key; populated after `connect` is emitted.
    readonly remotePublicKey: Buffer
    // Unique hash of this handshake; populated after `connect` is emitted.
    readonly handshakeHash: Buffer
    // The underlying transport stream; populated once the stream starts.
    readonly rawStream: Duplex & { readonly rtt?: number }
    // Resolves true once the handshake completed, false if it never will.
    readonly opened: Promise<boolean>
    readonly connected: boolean
    readonly keepAlive: number
    readonly timeout: number
    readonly enableSend: boolean
    readonly rawBytesWritten: number
    readonly rawBytesRead: number
    // Free pointer for upstream to store data here.
    userData: unknown
    start(rawStream?: Duplex | null, opts?: SecretStreamOptions): void
    setTimeout(ms: number): void
    setKeepAlive(ms: number): void
    sendKeepAlive(): void
    flush(): Promise<boolean>
    // Send an encrypted unordered message (UDX raw streams only).
    send(buffer: Buffer): Promise<void>
    trySend(buffer: Buffer): void
    static keyPair(seed?: Buffer): KeyPair
    on(event: 'handshake', listener: () => void): this
    on(event: 'connect', listener: () => void): this
    on(event: 'message', listener: (buffer: Buffer) => void): this
    on(event: string, listener: (...args: unknown[]) => void): this
  }
}
