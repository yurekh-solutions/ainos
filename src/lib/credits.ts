import { prisma } from './prisma'

export async function getCreditBalance(companyId: string): Promise<number> {
  const balance = await prisma.creditBalance.findUnique({ where: { companyId } })
  return balance?.balance ?? 0
}

export async function addCredits(companyId: string, amount: number, description: string) {
  // Atomic increment (never read-modify-write) so concurrent grants and
  // charges can never overwrite each other's balance.
  return prisma.$transaction(async (tx) => {
    const wallet = await tx.creditBalance.upsert({
      where: { companyId },
      update: { balance: { increment: amount } },
      create: { companyId, balance: amount },
    })
    await tx.creditTransaction.create({
      data: { companyId, type: 'credit', amount, balanceAfter: wallet.balance, description },
    })
    return wallet.balance
  })
}

export async function deductCredits(companyId: string, amount: number, description: string): Promise<{ success: boolean; balance: number; error?: string }> {
  return prisma.$transaction(async (tx) => {
    // Conditional atomic decrement: only touches the row while it still covers
    // the cost, so two concurrent deductions can never drive the wallet negative.
    const updated = await tx.creditBalance.updateMany({
      where: { companyId, balance: { gte: amount } },
      data: { balance: { decrement: amount } },
    })
    if (updated.count === 0) {
      const current = await tx.creditBalance.findUnique({ where: { companyId }, select: { balance: true } })
      return { success: false, balance: current?.balance ?? 0, error: 'Insufficient credits' }
    }
    const wallet = await tx.creditBalance.findUnique({ where: { companyId }, select: { balance: true } })
    const balance = wallet?.balance ?? 0
    await tx.creditTransaction.create({
      data: { companyId, type: 'debit', amount: -amount, balanceAfter: balance, description },
    })
    return { success: true, balance }
  })
}

export async function getCreditHistory(companyId: string, limit = 50) {
  return prisma.creditTransaction.findMany({
    where: { companyId },
    orderBy: { createdAt: 'desc' },
    take: limit
  })
}
