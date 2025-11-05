import React, { useState, useEffect } from 'react';
import './SkillsPreferences.css';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

export default function SkillsPreferences({ user, onSave, onCancel }) {
  const [userSkills, setUserSkills] = useState([]);
  const [userPreferences, setUserPreferences] = useState([]);
  const [selectedSubcategories, setSelectedSubcategories] = useState([]); // Array of selected subcategory objects
  const [skillSearch, setSkillSearch] = useState('');
  const [expandedCategories, setExpandedCategories] = useState({});
  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchCategoriesAndSubcategories();
    fetchUserServicePreferences();
  }, []);

  const getToken = () => {
    return localStorage.getItem('token') || sessionStorage.getItem('token');
  };

  // Fetch all categories and subcategories from database
  const fetchCategoriesAndSubcategories = async () => {
    try {
      const token = getToken();
      const response = await fetch(`${API_BASE_URL}/categories`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        console.log('📋 Categories fetched:', data);

        setCategories(data.categories || []);

        // Group subcategories by category
        const groupedSubcategories = {};
        if (data.subcategories) {
          data.subcategories.forEach(sub => {
            if (!groupedSubcategories[sub.category_id]) {
              groupedSubcategories[sub.category_id] = [];
            }
            groupedSubcategories[sub.category_id].push(sub);
          });
        }
        setSubcategories(groupedSubcategories);
      }
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  // Fetch user's current service preferences
  const fetchUserServicePreferences = async () => {
    try {
      const token = getToken();
      const response = await fetch(`${API_BASE_URL}/service-preferences`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        console.log('🎯 User preferences fetched:', data);

        if (data.success && data.data.categories) {
          // Flatten all selected subcategories into a single array
          const allSelectedSubcategories = [];
          const autoExpandCategories = {};

          data.data.categories.forEach(category => {
            if (category.subcategories.length > 0) {
              // Auto-expand categories that have selected subcategories
              autoExpandCategories[category.category_id] = true;

              category.subcategories.forEach(subcategory => {
                allSelectedSubcategories.push({
                  category_id: category.category_id,
                  subcategory_id: subcategory.subcategory_id,
                  category_name: category.category_name,
                  subcategory_name: subcategory.subcategory_name
                });
              });
            }
          });

          setSelectedSubcategories(allSelectedSubcategories);
          setExpandedCategories(autoExpandCategories);

          console.log('🎯 Selected subcategories set:', allSelectedSubcategories);
          console.log('🎯 Auto-expanded categories:', autoExpandCategories);
        }
      }
    } catch (error) {
      console.error('Error fetching user preferences:', error);
    }
  };

  // Check if a subcategory is selected
  const isSubcategorySelected = (categoryId, subcategoryId) => {
    return selectedSubcategories.some(item =>
      item.category_id === categoryId && item.subcategory_id === subcategoryId
    );
  };

  // Toggle subcategory selection
  const toggleSubcategory = async (category, subcategory) => {
    const isSelected = isSubcategorySelected(category.category_id, subcategory.subcategory_id);

    try {
      const token = getToken();

      if (isSelected) {
        // Remove preference
        const response = await fetch(`${API_BASE_URL}/service-preferences/${subcategory.subcategory_id}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });

        if (response.ok) {
          // Remove from local state
          setSelectedSubcategories(prev =>
            prev.filter(item =>
              !(item.category_id === category.category_id && item.subcategory_id === subcategory.subcategory_id)
            )
          );
          console.log('❌ Removed preference:', subcategory.subcategory_name);
        }
      } else {
        // Add preference
        const response = await fetch(`${API_BASE_URL}/service-preferences`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({
            category_id: category.category_id,
            subcategory_id: subcategory.subcategory_id
          })
        });

        if (response.ok) {
          // Add to local state
          const newSelection = {
            category_id: category.category_id,
            subcategory_id: subcategory.subcategory_id,
            category_name: category.category_name,
            subcategory_name: subcategory.subcategory_name
          };

          setSelectedSubcategories(prev => [...prev, newSelection]);
          console.log('✅ Added preference:', subcategory.subcategory_name);
        }
      }
    } catch (error) {
      console.error('Error toggling subcategory:', error);
      setError('Failed to update preference. Please try again.');
    }
  };

  // Toggle category expansion
  const toggleCategory = (categoryId) => {
    setExpandedCategories(prev => ({
      ...prev,
      [categoryId]: !prev[categoryId]
    }));
  };

  // Handle save (just notify parent that changes were made)
  const handleSave = async () => {
    setLoading(true);
    setError('');

    try {
      // Since we're saving preferences in real-time, just notify parent
      onSave({
        skills: userSkills,
        preferences: userPreferences,
        selectedSubcategories: selectedSubcategories,
        updatedUser: user // Pass the user data back
      });

      // Refresh the service preferences display if function exists
      if (window.refreshServicePreferences) {
        window.refreshServicePreferences();
      }
    } catch (error) {
      console.error('Save error:', error);
      setError('Failed to save changes. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Get all subcategory names for skill suggestions
  const getAllSubcategoryNames = () => {
    const allSubcategories = [];
    Object.values(subcategories).forEach(categorySubcategories => {
      categorySubcategories.forEach(subcategory => {
        if (!allSubcategories.includes(subcategory.subcategory_name)) {
          allSubcategories.push(subcategory.subcategory_name);
        }
      });
    });
    return allSubcategories;
  };

  const filteredSkills = getAllSubcategoryNames().filter(skill =>
    skill.toLowerCase().includes(skillSearch.toLowerCase()) &&
    !userSkills.includes(skill)
  );

  const addSkill = (skill) => {
    if (!userSkills.includes(skill)) {
      setUserSkills([...userSkills, skill]);
      setSkillSearch('');
    }
  };

  const removeSkill = (skill) => {
    setUserSkills(userSkills.filter(s => s !== skill));
  };

  const isServiceProvider = user?.user_type === 'service_provider';

  return (
    <div className="skills-preferences-modal">
      <div className="skills-preferences-content">
        <div className="skills-preferences-header">
          <h2>Skills and Service Preferences</h2>
          <button className="close-btn" onClick={onCancel}>×</button>
        </div>

        {error && <div className="error-message">{error}</div>}

        <div className="skills-preferences-body">
          {/* Skills Section */}
          <div className="section">
            <h3>Skills</h3>
            <p className="section-description">
              Add skills that {isServiceProvider ? 'you offer' : 'you\'re looking for'} from service providers.
            </p>

            <div className="skill-input-section">
              <div className="skill-search">
                <input
                  type="text"
                  placeholder="Search for skills..."
                  value={skillSearch}
                  onChange={(e) => setSkillSearch(e.target.value)}
                />
                {skillSearch && filteredSkills.length > 0 && (
                  <div className="skill-suggestions">
                    {filteredSkills.slice(0, 5).map((skill, index) => (
                      <div
                        key={index}
                        className="skill-suggestion"
                        onClick={() => addSkill(skill)}
                      >
                        {skill}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="selected-skills">
              {userSkills.map((skill, index) => (
                <span key={index} className="skill-tag">
                  {skill}
                  <button onClick={() => removeSkill(skill)} className="remove-skill">×</button>
                </span>
              ))}
            </div>
          </div>

          {/* Service Preferences Section */}
          <div className="section">
            <h3>Service Categories</h3>
            <p className="section-description">
              Select specific subcategories of services {isServiceProvider ? 'you provide' : 'you\'re interested in'}.
            </p>

            <div className="categories-list">
              {categories.map((category) => (
                <div key={category.category_id} className="category-item">
                  <div
                    className="category-header"
                    onClick={() => toggleCategory(category.category_id)}
                  >
                    <span className="category-name">{category.category_name}</span>
                    <span className={`category-arrow ${expandedCategories[category.category_id] ? 'expanded' : ''}`}>
                      ▼
                    </span>
                  </div>

                  {expandedCategories[category.category_id] && (
                    <div className="subcategories-container">
                      <div className="subcategories-list">
                        {(subcategories[category.category_id] || []).map((subcategory) => (
                          <div
                            key={subcategory.subcategory_id}
                            className={`subcategory-item ${isSubcategorySelected(category.category_id, subcategory.subcategory_id) ? 'selected' : ''}`}
                            onClick={() => toggleSubcategory(category, subcategory)}
                          >
                            <input
                              type="checkbox"
                              checked={isSubcategorySelected(category.category_id, subcategory.subcategory_id) || false}
                              onChange={() => {}} // Prevent default onChange, we handle click on the div
                              readOnly
                            />
                            <span className="subcategory-label">{subcategory.subcategory_name}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="skills-preferences-actions">
          <button className="btn-secondary" onClick={onCancel}>
            Cancel
          </button>
          <button
            className="btn-primary"
            onClick={handleSave}
            disabled={loading}
          >
            {loading ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
}