import { expect, test } from '@fixtures';
import { BonusStatus } from '@shared/enums/bonus-status.enum';
import { ErrorCode } from '@shared/enums/error-code.enum';

test.describe('Bonus UI', { tag: ['@ui', '@bonus'] }, () => {
  test('opt-in activates the bonus and then blocks withdrawal until wagering is met', async ({
    playerService,
    logInAs,
    walletPage,
  }) => {
    const player = await playerService.createPlayer({
      realBalance: 50,
      bonus: { status: 'AVAILABLE' },
    });
    expect(player.bonus, 'Test player should have a welcome bonus offer').not.toBeNull();
    const bonusCard = walletPage.bonusCard(player.bonus!.id);
    await logInAs(player);

    await walletPage.open();
    await bonusCard.statusShouldBe(BonusStatus.Available);
    await bonusCard.optIn();

    await walletPage.successMessageShouldBe('Bonus activated');
    await bonusCard.statusShouldBe(BonusStatus.Active);
    await bonusCard.wagerProgressShouldBeShown();
    await walletPage.balancesShouldBe({ real: 50, bonus: 20, total: 70 });
    await walletPage.header.bonusBalanceShouldBe(20);

    await walletPage.withdraw(10);

    await walletPage.errorShouldHaveCode(ErrorCode.WithdrawalBlockedByWager);
    await walletPage.balancesShouldBe({ real: 50, bonus: 20, total: 70 });
  });
});
