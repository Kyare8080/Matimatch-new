import { useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./ServiceProviderSignupPage.css";
import matimatchLogo from "../assets/images/matimatch_logo_v2-removebg-preview.png";
import VerificationUpload from "../components/VerificationUpload";
import OCRIdUpload from "../components/OCRIdUpload";
import IDVerification from "../components/IDVerification";

// API configuration
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// All barangays in Mati City, Davao Oriental
const MATI_CITY_BARANGAYS = [
  'Badas', 'Bicu', 'Boso', 'Cabuaya', 'Central', 'Culasian', 'Dahican', 
  'Dawan', 'Don Enrique Lopez', 'Don Martin Marundan', 'Don Salvador Lopez Sr.', 
  'Lawigan', 'Libudon', 'Luban', 'Matiao', 'Mayo', 'Sainz', 'Tagabakid', 
  'Tagbinonga', 'Taguibo', 'Tamisan', 'Tres de Mayo'
];

// Service categories for service providers
const SERVICE_CATEGORIES = [
  // Home Services
  'Plumbing',
  'Electrical Repairs',
  'Appliance Repair',
  'House Cleaning',
  'Gardening/Landscaping',
  'Pest Control',
  'Painting',
  
  // Education & Tutoring
  'Academic - Elementary',
  'Academic - High School',
  'Academic - College',
  'Arts & Music',
  'Special Skills',
  'Exam Preparation',
  
  // Beauty & Personal Care
  'Haircut & Styling',
  'Manicure & Pedicure',
  'Massage Therapy',
  'Makeup Artistry',
  'Hair Treatment',
  
  // Skilled Labor & Construction
  'Carpentry',
  'Welding & Metal Works',
  'Masonry & Concrete',
  'Tile Setting & Flooring',
  'Roof Repair',
  
  // Tech & IT Support
  'Computer Repair',
  'WiFi & Network Setup',
  'Smartphone Repair',
  'Website & Social Media Help',
  'Photo & Video Editing',
  
  // Delivery & Errands
  'Food Delivery',
  'Grocery & Market Shopping',
  'Package & Document Delivery',
  'Water Refilling Delivery',
  'Pharmacy Errands',
  
  // Event Services
  'Videography & Photography',
  'Catering & Food Serving',
  'Hosting / Emcee',
  'Sound System & Music (DJ/Band)',
  'Event Planning',
  
  // Automotive Services
  'Motorcycle Repair',
  'Car Repair',
  'Car/Motorcycle Cleaning',
  'Electrical & Battery Check',
  
  // Health & Caregiving
  'Babysitting / Child Care',
  'Elderly Care & Companion',
  'Nursing Care',
  'Therapeutic Massage'
];

export default function ServiceProviderSignupPage() {
  const [currentStep, setCurrentStep] = useState(1);
  const [extractedData, setExtractedData] = useState(null);
  const [faceVerified, setFaceVerified] = useState(false);
  const [faceVerificationData, setFaceVerificationData] = useState(null);
  const [formData, setFormData] = useState({
    firstName: "",
    middleName: "",
    lastName: "",
    email: "",
    dateOfBirth: "",
    phoneNumber: "",
    address: "",
    barangay: "",
    serviceCategories: "",
    gender: "",
    password: "",
    confirmPassword: ""
  });
  const [verificationFiles, setVerificationFiles] = useState([]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleServiceCategoryChange = (e) => {
    const { value } = e.target;
    setFormData(prev => ({
      ...prev,
      serviceCategories: value
    }));
  };

  const handleVerificationFilesChange = (files) => {
    setVerificationFiles(files);
  };

  const handleVerificationError = (errors) => {
    console.warn('Verification upload errors:', errors);
  };

  const handleOCRExtraction = (data) => {
    setExtractedData(data);
    // Pre-fill form with extracted data
    setFormData(prev => ({
      ...prev,
      firstName: data.firstName || prev.firstName,
      middleName: data.middleName || prev.middleName,
      lastName: data.lastName || prev.lastName,
      dateOfBirth: data.dateOfBirth || prev.dateOfBirth,
      address: data.address || prev.address
    }));
    setError("");
  };

  const handleOCRError = (error) => {
    setError(error);
  };

  const handleFaceVerificationComplete = (result) => {
    console.log('Face verification result:', result);
    setFaceVerificationData(result);

    if (result.success) {
      setFaceVerified(true);
      // Store ID type in form data
      setFormData(prev => ({
        ...prev,
        id_type: result.idType
      }));
      setError("");
      // Proceed to personal info step
      setCurrentStep(2);
    } else {
      setError('Face verification failed. Please ensure your selfie matches your ID photo and try again.');
    }
  };

  const nextStep = () => {
    if (currentStep === 1 && extractedData) {
      setCurrentStep(1.5); // Go to face verification
      setError("");
    } else if (currentStep === 1.5 && faceVerified) {
      setCurrentStep(2); // Go to personal info
      setError("");
    } else if (currentStep === 2 && validateForm()) {
      setCurrentStep(3); // Go to document verification
      setError("");
    }
  };

  const prevStep = () => {
    if (currentStep === 3) {
      setCurrentStep(2);
    } else if (currentStep === 2) {
      setCurrentStep(1.5);
    } else if (currentStep === 1.5) {
      setCurrentStep(1);
    }
    setError("");
  };

  const canProceedFromOCR = useMemo(() => {
    return extractedData !== null;
  }, [extractedData]);

  const canProceedToVerification = useMemo(() => {
    // Simple validation without side effects
    return formData.firstName.trim() &&
           formData.lastName.trim() &&
           formData.email.trim() &&
           formData.password &&
           formData.confirmPassword &&
           formData.password === formData.confirmPassword &&
           formData.password.length >= 8;
  }, [formData]);

  const isVerificationComplete = useMemo(() => {
    const requiredTypes = ['government_id', 'selfie_with_id', 'resume_cv'];
    return requiredTypes.every(type =>
      verificationFiles.some(file => file.requirementType === type)
    );
  }, [verificationFiles]);

  const validateForm = () => {
    // Clear previous errors
    setError("");
    setSuccess("");

    if (!formData.firstName.trim()) {
      setError("First name is required");
      return false;
    }

    if (!formData.lastName.trim()) {
      setError("Last name is required");
      return false;
    }

    if (!formData.email.trim()) {
      setError("Email is required");
      return false;
    }

    if (!formData.password) {
      setError("Password is required");
      return false;
    }

    if (!formData.confirmPassword) {
      setError("Password confirmation is required");
      return false;
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      setError("Please enter a valid email address");
      return false;
    }

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match");
      return false;
    }

    if (formData.password.length < 8) {
      setError("Password must be at least 8 characters long");
      return false;
    }

    // Password strength validation
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/;
    if (!passwordRegex.test(formData.password)) {
      setError("Password must contain at least one uppercase letter, one lowercase letter, and one number");
      return false;
    }

    // Phone number validation (if provided)
    if (formData.phoneNumber && !/^\+?[\d\s\-\(\)]{10,}$/.test(formData.phoneNumber.trim())) {
      setError("Please enter a valid phone number");
      return false;
    }

    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (currentStep === 1) {
      // OCR step - validation handled by nextStep
      nextStep();
      return;
    }

    if (currentStep === 2) {
      // Personal info step
      nextStep();
      return;
    }

    // Step 3: Submit registration with verification documents
    if (!validateForm() || !isVerificationComplete()) {
      setError("Please complete all required fields and upload all required verification documents.");
      return;
    }

    setIsLoading(true);
    setError("");
    setSuccess("");

    try {
      // Create FormData for multipart upload
      const submitFormData = new FormData();

      // Add user data
      submitFormData.append('first_name', formData.firstName.trim());
      submitFormData.append('middle_name', formData.middleName.trim() || '');
      submitFormData.append('last_name', formData.lastName.trim());
      submitFormData.append('email', formData.email.trim().toLowerCase());
      submitFormData.append('date_of_birth', formData.dateOfBirth);
      submitFormData.append('phone_number', formData.phoneNumber.trim());
      submitFormData.append('address', formData.address.trim());
      submitFormData.append('barangay', formData.barangay);
      submitFormData.append('service_categories', formData.serviceCategories);
      submitFormData.append('gender', formData.gender || '');
      submitFormData.append('password', formData.password);
      submitFormData.append('user_type', 'service_provider');

      // Add verification documents
      verificationFiles.forEach((fileData, index) => {
        submitFormData.append(`verification_files[${index}]`, fileData.file);
        submitFormData.append(`verification_types[${index}]`, fileData.requirementType);
        submitFormData.append(`verification_categories[${index}]`, fileData.category);
      });

      const response = await fetch(`${API_BASE_URL}/auth/register-with-verification`, {
        method: 'POST',
        body: submitFormData
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess('Registration successful! Your documents are being processed for verification. Please login to access your account.');
        setTimeout(() => {
          navigate('/login', {
            state: {
              message: 'Account created successfully! Your verification documents are being processed.',
              email: formData.email.trim().toLowerCase()
            }
          });
        }, 3000);
      } else {
        // Handle different types of errors
        if (response.status === 400) {
          setError(data.message || 'Invalid input. Please check your information and try again.');
        } else if (response.status === 409) {
          setError('An account with this email already exists. Please use a different email or login instead.');
        } else if (response.status === 500) {
          setError('Server error. Please try again later.');
        } else {
          setError(data.message || 'Registration failed. Please try again.');
        }
      }
    } catch (error) {
      console.error('Registration error:', error);
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        setError('Unable to connect to the server. Please check your internet connection and try again.');
      } else {
        setError('An unexpected error occurred. Please try again later.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="provider-signup-page">
      <div className="provider-signup-container">
        <div className="provider-signup-form-section">
          <div className="provider-signup-form-container">
            {/* Back Button */}
            <Link to="/signup" className="provider-back-button">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="15,18 9,12 15,6"></polyline>
              </svg>
              Back
            </Link>

            <h1>Service Provider Sign up</h1>

            {/* Step Indicator */}
            <div className="step-indicator">
              <div className={`step ${currentStep >= 1 ? 'active' : ''}`}>
                <span className="step-number">1</span>
              </div>
              <div className="step-separator"></div>
              <div className={`step ${currentStep >= 1.5 ? 'active' : ''}`}>
                <span className="step-number">2</span>
              </div>
              <div className="step-separator"></div>
              <div className={`step ${currentStep >= 2 ? 'active' : ''}`}>
                <span className="step-number">3</span>
              </div>
              <div className="step-separator"></div>
              <div className={`step ${currentStep >= 3 ? 'active' : ''}`}>
                <span className="step-number">4</span>
              </div>
            </div>

            {error && <div className="provider-error-message">{error}</div>}
            {success && <div className="provider-success-message">{success}</div>}
          
            <form onSubmit={handleSubmit}>
              {/* Step 1: OCR ID Upload */}
              {currentStep === 1 && (
                <div className="form-step">
                  <OCRIdUpload
                    onExtractedData={handleOCRExtraction}
                    onError={handleOCRError}
                    disabled={isLoading}
                  />

                  <button
                    type="submit"
                    className="provider-signup-button"
                    disabled={isLoading || !canProceedFromOCR}
                  >
                    {canProceedFromOCR ? 'Continue to Face Verification' : 'Upload ID to Continue'}
                  </button>
                </div>
              )}

              {/* Step 1.5: Face Verification */}
              {currentStep === 1.5 && (
                <div className="form-step">
                  <IDVerification
                    onVerificationComplete={handleFaceVerificationComplete}
                    userId={formData.email || 'anonymous'}
                  />
                </div>
              )}

              {/* Step 2: Personal Information (Pre-filled from OCR) */}
              {currentStep === 2 && (
                <div className="form-step">
              <div className="provider-form-columns">
                <div className="form-column">
                  <div className="provider-input-group">
                    <label>First Name *</label>
                    <input
                      type="text"
                      name="firstName"
                      value={formData.firstName}
                      onChange={handleInputChange}
                      placeholder="Enter your first name"
                      disabled={isLoading}
                      required
                    />
                  </div>

                  <div className="provider-input-group">
                    <label>Last Name *</label>
                    <input
                      type="text"
                      name="lastName"
                      value={formData.lastName}
                      onChange={handleInputChange}
                      placeholder="Enter your last name"
                      disabled={isLoading}
                      required
                    />
                  </div>

                  <div className="provider-input-group">
                    <label>Email *</label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      placeholder="Enter your email"
                      disabled={isLoading}
                      required
                    />
                  </div>

                  <div className="provider-input-group">
                    <label>Password *</label>
                    <input
                      type="password"
                      name="password"
                      value={formData.password}
                      onChange={handleInputChange}
                      placeholder="Enter password (min 8 characters)"
                      disabled={isLoading}
                      required
                    />
                  </div>
                </div>

                <div className="form-column">
                  <div className="provider-input-group">
                    <label>Phone Number</label>
                    <input
                      type="tel"
                      name="phoneNumber"
                      value={formData.phoneNumber}
                      onChange={handleInputChange}
                      placeholder="Enter phone number"
                      disabled={isLoading}
                    />
                  </div>

                  <div className="provider-input-group">
                    <label>Barangay in Mati City</label>
                    <select
                      name="barangay"
                      value={formData.barangay}
                      onChange={handleInputChange}
                      disabled={isLoading}
                      className="provider-dropdown"
                    >
                      <option value="">Select your barangay</option>
                      {MATI_CITY_BARANGAYS.map(barangay => (
                        <option key={barangay} value={barangay}>
                          Barangay {barangay}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="provider-input-group">
                    <label>Primary Service Category</label>
                    <select
                      name="serviceCategories"
                      value={formData.serviceCategories}
                      onChange={handleServiceCategoryChange}
                      disabled={isLoading}
                      className="provider-dropdown"
                    >
                      <option value="">Select your primary service category</option>
                      {SERVICE_CATEGORIES.map(category => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="provider-input-group">
                    <label>Confirm Password *</label>
                    <input
                      type="password"
                      name="confirmPassword"
                      value={formData.confirmPassword}
                      onChange={handleInputChange}
                      placeholder="Confirm password"
                      disabled={isLoading}
                      required
                    />
                  </div>
                </div>
              </div>

                  <div className="form-step-actions">
                    <button
                      type="button"
                      onClick={prevStep}
                      className="provider-back-button-step"
                      disabled={isLoading}
                    >
                      ← Back to Face Verification
                    </button>
                    <button type="submit" className="provider-signup-button" disabled={isLoading || !canProceedToVerification}>
                      {canProceedToVerification ? 'Continue to Document Verification' : 'Please Complete Form'}
                    </button>
                  </div>
                </div>
              )}

              {/* Step 3: Document Verification */}
              {currentStep === 3 && (
                <div className="form-step">
                  <VerificationUpload
                    userType="service_provider"
                    onFilesChange={handleVerificationFilesChange}
                    onValidationError={handleVerificationError}
                    disabled={isLoading}
                  />

                  <div className="form-step-actions">
                    <button
                      type="button"
                      onClick={prevStep}
                      className="provider-back-button-step"
                      disabled={isLoading}
                    >
                      ← Back to Personal Info
                    </button>
                    <button
                      type="submit"
                      className="provider-signup-button"
                      disabled={isLoading || !isVerificationComplete}
                    >
                      {isLoading ? 'Creating Account...' : 'Complete Registration'}
                    </button>
                  </div>
                </div>
              )}
            </form>

            <div className="provider-login-link">
              Already have an account? <Link to="/login">Login</Link>
            </div>
          </div>
        </div>

        <div className="provider-logo-section">
          <div className="provider-logo-container">
            <img src={matimatchLogo} alt="MatiMatch Logo" className="provider-logo" />
          </div>
        </div>
      </div>
    </div>
  );
} 