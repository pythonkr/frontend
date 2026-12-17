import { seedCms } from './cms.ts'
import { seedEvents } from './events.ts'
import { seedMisc } from './misc.ts'
import { seedShop } from './shop.ts'
import { seedUsers } from './users.ts'

export const seedDb = () => {
  seedUsers()
  seedEvents()
  seedCms()
  seedShop()
  seedMisc()
}
