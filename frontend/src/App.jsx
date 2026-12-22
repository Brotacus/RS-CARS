import './styles/admin.css'
import './styles/form.css'
import {createBrowserRouter, Navigate} from 'react-router-dom'
import ProtectedRoute from './admin/ProtectedRoute'
import Dashboard from './admin/Dashboard'
import CarsList from './admin/CarsList'
import CarForm from './admin/CarForm'

export const router = createBrowserRouter([{
  path: '/admin', element:<ProtectedRoute/>, children:[
    {index:true, element:<Dashboard/>},
    {path:'dashboard', element:<Dashboard/>},
    {path:'masini', element:<CarsList/>},
    {path:'masini/adauga', element:<CarForm key="new"/>},
    {path:'masini/:id/editare', element:<CarForm key="edit"/>},
    {path:'*', element:<Navigate to="/admin" replace/>}
  ]
},{path:'*',element:<Navigate to="/admin" replace/>}])
