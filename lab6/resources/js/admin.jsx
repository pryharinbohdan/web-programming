import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import Dashboard from './admin/Dashboard';
import ProductIndex from './admin/ProductIndex';
import CategoryIndex from './admin/CategoryIndex';

const screens = {
    overview: Dashboard,
    products: ProductIndex,
    categories: CategoryIndex,
};

const container = document.getElementById('admin-content');
const Screen = container ? screens[container.dataset.screen] : null;

if (container && Screen) {
    createRoot(container).render(
        <StrictMode>
            <Screen />
        </StrictMode>,
    );
}