import prisma from '@common/utils/prisma';
import { OAuthProvider } from '@generated/prisma/client';

export class OAuthRepo {
  static async findAccountWithUser(provider: OAuthProvider, providerUserId: string) {
    return await prisma.oAuthAccount.findUnique({
      where: {
        provider_providerUserId: {
          provider,
          providerUserId,
        },
      },
      include: {
        user: true,
      },
    });
  }

  static async createUserWithOAuthAccount(input: {
    name: string;
    email: string;
    provider: OAuthProvider;
    providerUserId: string;
  }) {
    const normalizedEmail = input.email.trim().toLowerCase();

    return await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: input.name,
          email: normalizedEmail,
          password: null,
        },
      });

      await tx.oAuthAccount.create({
        data: {
          userId: user.userId,
          provider: input.provider,
          providerUserId: input.providerUserId,
        },
      });

      return user;
    });
  }
}
