import { AuthPage } from './auth.page';
import { step } from '@utils/decorators';

export class LoginPage extends AuthPage {
  protected readonly path = '/login';
  protected readonly title = 'Log in';

  @step('Log in as {0}')
  public async logIn(email: string, password: string): Promise<void> {
    await this.fillCredentials(email, password);
    await this.submit();
  }
}
