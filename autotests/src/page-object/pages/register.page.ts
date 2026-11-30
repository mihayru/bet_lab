import { AuthPage } from './auth.page';
import { step } from '@utils/decorators';

export class RegisterPage extends AuthPage {
  protected readonly path = '/register';
  protected readonly title = 'Create account';

  @step('Sign up as {0}')
  public async signUp(email: string, password: string): Promise<void> {
    await this.fillCredentials(email, password);
    await this.submit();
  }
}
