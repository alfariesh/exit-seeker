import { createMMKV } from 'react-native-mmkv'
import { createClusterStore, type ClusterStore } from '@/features/cluster/data-access/cluster-store'
import { createMmkvCache } from '@/features/cluster/data-access/mmkv-cache'

// A new key since Phase 3.2: the template's key holds a saved devnet choice and an empty mainnet URL, which would
// otherwise outrank the mainnet proxy default on phones that ran earlier builds.
export const APP_CLUSTER_STORAGE_KEY = 'exit:cluster'
export const APP_STORAGE_ID = 'mobile'

const storage = createMMKV({ id: APP_STORAGE_ID })

export interface ClusterProviderConfig {
  store: ClusterStore
}

export function createClusterProps(): ClusterProviderConfig {
  const store = createClusterStore({
    cache: createMmkvCache({ storage, storageKey: APP_CLUSTER_STORAGE_KEY }),
  })
  return { store }
}
