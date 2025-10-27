import React, { useEffect, useRef } from 'react';

function PayPalButton({ buttonId, planName }) {
  const paypalRef = useRef(null);

  useEffect(() => {
    // Check if PayPal SDK is loaded
    if (window.paypal && buttonId) {
      // Clear any existing buttons
      if (paypalRef.current) {
        paypalRef.current.innerHTML = '';
      }

      // Render PayPal hosted button
      window.paypal.HostedButtons({
        hostedButtonId: buttonId,
      }).render(paypalRef.current);
    }
  }, [buttonId]);

  return (
    <div
      ref={paypalRef}
      className="paypal-button-container"
      style={{ minHeight: '45px' }}
    />
  );
}

export default PayPalButton;
