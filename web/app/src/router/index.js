import {createRouter, createWebHistory} from 'vue-router'
import Home from '@/views/Home'

// Detail views are lazy-loaded so their heavy dependencies (e.g. charting)
// stay out of the boot bundle that blocks the dashboard's first render.
const EndpointDetails = () => import(/* webpackChunkName: "details" */ '@/views/EndpointDetails');
const SuiteDetails = () => import(/* webpackChunkName: "details" */ '@/views/SuiteDetails');

const routes = [
    {
        path: '/',
        name: 'Home',
        component: Home
    },
    {
        path: '/endpoints/:key',
        name: 'EndpointDetails',
        component: EndpointDetails,
    },
    {
        path: '/suites/:key',
        name: 'SuiteDetails',
        component: SuiteDetails
    }
];

const router = createRouter({
    history: createWebHistory(process.env.BASE_URL),
    routes
});

export default router;
