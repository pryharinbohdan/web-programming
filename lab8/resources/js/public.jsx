import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import ProductNotifications from './components/ProductNotifications';

const container = document.getElementById('product-notifications-root');

if (container) {
    createRoot(container).render(
        <StrictMode>
            <ProductNotifications />
        </StrictMode>,
    );
}
