import { afterAll, beforeAll } from "vitest"
import { connectToTestDatabase, disconnectToDatabase } from "./test.database.ts"

export const setupDatabase = () => {

  beforeAll(async () => { 
    await connectToTestDatabase()
  })

  afterAll(async () => {
    await disconnectToDatabase()
  })
}