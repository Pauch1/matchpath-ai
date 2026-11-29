
import { ref } from 'vue';
import { useRouter } from 'vue-router';

import {
  IonPage,
  IonContent,
  IonButton,
  IonIcon
} from '@ionic/vue';

import {
  mailOutline,
  lockClosedOutline,
  eyeOutline,
  eyeOffOutline,
  checkmarkCircleOutline,
  shieldCheckmarkOutline,
  arrowForwardOutline,
  alertCircleOutline
} from 'ionicons/icons';

import {
  loginUser,
  resetPassword
} from '@/services/authService';

import { DASHBOARD_ROUTES } from '@/types/auth';

const router = useRouter();

const email = ref('');
const password = ref('');
const showPassword = ref(false);
const rememberMe = ref(false);
const loading = ref(false);
const errorMessage = ref('');

async function handleLogin() {
  errorMessage.value = '';

  if (!email.value.trim() || !password.value) {
    errorMessage.value = 'Please enter your email and password.';
    return;
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) {
    errorMessage.value = 'Please enter a valid email address.';
    return;
  }

  loading.value = true;

  try {
    const profile = await loginUser(
      email.value,
      password.value
    );

    await router.replace(DASHBOARD_ROUTES[profile.role]);

  } catch (error: any) {
    console.error('Login error:', error);

    const code = error?.code;

    if (
      code === 'auth/invalid-credential' ||
      code === 'auth/user-not-found' ||
      code === 'auth/wrong-password'
    ) {
      errorMessage.value = 'Invalid email or password.';
    } else if (code === 'auth/too-many-requests') {
      errorMessage.value = 'Too many attempts. Please try again later.';
    } else if (code === 'auth/network-request-failed') {
      errorMessage.value = 'Network error. Check your internet connection.';
    } else {
      errorMessage.value =
        error?.message || 'Unable to sign in. Please try again.';
    }
  } finally {
    loading.value = false;
  }
}

async function forgotPassword() {
  errorMessage.value = '';

  if (!email.value.trim()) {
    errorMessage.value = 'Enter your email address first.';
    return;
  }

  try {
    await resetPassword(email.value);
    errorMessage.value = 'Password reset email sent. Check your inbox.';
  } catch (error: any) {
    errorMessage.value =
      'Unable to send password reset email. Please check your email address.';
  }
}
