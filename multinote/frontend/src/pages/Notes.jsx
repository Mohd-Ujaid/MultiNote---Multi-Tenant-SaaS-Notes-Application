import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const Notes = () => {
  const navigate = useNavigate();

  useEffect(() => {
    // Redirect to view notes by default
    navigate('/view-notes', { replace: true });
  }, [navigate]);

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">Redirecting to your notes...</p>
      </div>
    </div>
  );
};

export default Notes;