
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { registerUser } from '@/services/authService';

import {
  IonPage,
  IonContent,
  IonButton,
  IonIcon
} from '@ionic/vue';

import {
  personOutline,
  businessOutline,
  mailOutline,
  lockClosedOutline,
  eyeOutline,
  eyeOffOutline,
  peopleOutline,
  checkmarkCircleOutline,
  shieldCheckmarkOutline,
  arrowForwardOutline,
  alertCircleOutline
} from 'ionicons/icons';

const router = useRouter();

const role = ref('msme');
const fullName = ref('');
const organization = ref('');
const email = ref('');
const password = ref('');
const confirmPassword = ref('');

const showPassword = ref(false);
const showConfirmPassword = ref(false);
const acceptedTerms = ref(false);
const loading = ref(false);
const errorMessage = ref('');

const roleDescription = computed(
  () => 'Register your business and access technology assistance.'
);

async function handleRegister() {
  errorMessage.value = '';

  if (
    !fullName.value.trim() ||
    !organization.value.trim() ||
    !email.value.trim() ||
    !password.value ||
    !confirmPassword.value
  ) {
    errorMessage.value = 'Please complete all required fields.';
    return;
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) {
    errorMessage.value = 'Please enter a valid email address.';
    return;
  }

  if (password.value.length < 8) {
    errorMessage.value = 'Password must contain at least 8 characters.';
    return;
  }

  if (password.value !== confirmPassword.value) {
    errorMessage.value = 'Passwords do not match.';
    return;
  }

  if (!acceptedTerms.value) {
    errorMessage.value = 'Please accept the Terms of Service and Privacy Policy.';
    return;
  }

  loading.value = true;

  try {
    await registerUser({
      fullName: fullName.value,
      organization: organization.value,
      email: email.value,
      password: password.value
    });

    await router.replace('/msme/dashboard');
  } catch (error: any) {
    console.error('Registration error:', error);

    const code = error?.code;

    if (code === 'auth/email-already-in-use') {
      errorMessage.value = 'This email address is already registered.';
    } else if (code === 'auth/weak-password') {
      errorMessage.value = 'Please use a stronger password.';
    } else if (code === 'auth/invalid-email') {
      errorMessage.value = 'Please enter a valid email address.';
    } else if (code === 'auth/network-request-failed') {
      errorMessage.value = 'Network error. Check your internet connection.';
    } else {
      errorMessage.value =
        error?.message || 'Registration failed. Please try again.';
    }
  } finally {
    loading.value = false;
  }
}
