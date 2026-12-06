declare module 'corestore' {
  import type { Duplex } from 'node:stream'

  // A live replication peer of a Hypercore. `remoteLength` is the peer's
  // advertised core length (0 while its fork differs or before its first sync),
  // useful for waiting until a peer has the blocks we just appended.
  export interface HypercorePeer {
    readonly remotePublicKey: Buffer
    readonly remoteLength: number
    readonly remoteContiguousLength: number
    readonly remoteFork: number
    readonly remoteOpened: boolean
    readonly remoteCanUpgrade: boolean
    readonly remoteUploading: boolean
    readonly remoteDownloading: boolean
    readonly remoteSynced: boolean
    readonly remoteHasManifest: boolean
    readonly remoteAllowPush: boolean
    readonly paused: boolean
    readonly removed: boolean
    readonly stats: Record<string, unknown>
    readonly stream: Duplex
  }

  export interface Hypercore {
    readonly key: Buffer
    readonly discoveryKey: Buffer
    readonly length: number
    readonly byteLength: number
    readonly writable: boolean
    readonly opened: boolean
    readonly closed: boolean
    // Peers this core is replicating with; empty until the core is ready.
    readonly peers: ReadonlyArray<HypercorePeer>
    ready(): Promise<void>
    close(): Promise<void>
    get(index: number, opts?: Record<string, unknown>): Promise<Buffer | null>
    seek(bytes: number, opts?: Record<string, unknown>): Promise<[number, number] | null>
    append(blocks: ReadonlyArray<Uint8Array> | Uint8Array): Promise<void>
    clear(start: number, end?: number, opts?: Record<string, unknown>): Promise<void>
    has(start: number, end?: number): Promise<boolean>
    download(range: { readonly start: number; readonly end: number }): {
      done(): Promise<void>
      destroy(): void
    }
    update(opts?: { readonly wait?: boolean }): Promise<boolean>
    compact(): Promise<void>
    getUserData(key: string): Promise<Buffer | null>
    setUserData(key: string, value: Uint8Array): Promise<void>
    on(event: 'peer-add' | 'peer-remove', handler: (peer: HypercorePeer) => void): void
    on(event: string, handler: (...args: unknown[]) => void): void
    off(event: string, handler: (...args: unknown[]) => void): void
  }

  // Corestore 7 hands `encryption` to Hypercore as-is: a raw key buffer, a
  // `{ key }` object (block encryption at rest and on the wire), or a custom
  // HypercoreEncryption provider. `encryptionKey` is the deprecated predecessor
  // and is still accepted by Corestore for back compatibility.
  export interface CoreGetOptions {
    /** Block encryption for this core: a key, `{ key }`, or a provider. */
    readonly encryption?: Buffer | CoreEncryptionOptions | CoreEncryptionProvider
    /** @deprecated use `encryption: { key }` */
    readonly encryptionKey?: Buffer
  }

  export interface CoreEncryptionOptions {
    readonly key: Buffer
    /** Treat `key` as an already derived block key rather than a root key. */
    readonly block?: boolean
  }

  /** A custom Hypercore encryption provider (the `hypercore-encryption` interface). */
  export interface CoreEncryptionProvider {
    padding(core: unknown, index: number): number
    encrypt(index: number, block: Buffer, fork: number, core: unknown): void | Promise<void>
    decrypt(index: number, block: Buffer, core: unknown): void | Promise<void>
  }

  export default class Corestore {
    constructor(
      storage: string | import('hypercore-storage').default,
      opts?: Record<string, unknown>
    )
    ready(): Promise<void>
    // rocksdb column families back sibling local stores (e.g. the worker's local HyperDB).
    readonly storage: {
      readonly rocks: { columnFamily(name: string): unknown }
    }
    // Deterministic: derived from the store's persisted primary key + name,
    // so the same storage dir yields the same keypair on every open.
    createKeyPair(name: string): Promise<{
      readonly publicKey: Buffer
      readonly secretKey: Buffer
    }>
    // Namespaced session sharing this store's storage and replication.
    namespace(name: string | Buffer): Corestore
    session(opts?: Record<string, unknown>): Corestore
    get(opts: { name: string } & CoreGetOptions): Hypercore
    get(opts: { key: Buffer } & CoreGetOptions): Hypercore
    get(opts: { keyPair: import('hypercore-crypto').KeyPair } & CoreGetOptions): Hypercore
    get(key: Buffer): Hypercore
    // a boolean opens a fresh protocol stream (isInitiator) for piping two stores directly
    replicate(target: Duplex | boolean): Duplex
    suspend(opts?: { readonly log?: (msg: string) => void }): Promise<void>
    resume(opts?: { readonly log?: (msg: string) => void }): Promise<void>
    close(): Promise<void>
  }
}
