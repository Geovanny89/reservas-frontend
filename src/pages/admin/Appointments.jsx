import { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/client';
import AdminLayout from '../../components/AdminLayout';
import ResponsiveTable from '../../components/ResponsiveTable';
import ResponsiveCalendar from '../../components/ResponsiveCalendar';
import { Check, X } from 'lucide-react';

const STATUS_LABELS = {
  pending: { label: 'Pendiente', color: '#f59e0b' },
  confirmed: { label: 'Confirmada', color: '#10b981' },
  attention: { label: 'En atención', color: '#3b82f6' },
  done: { label: 'Completada', color: '#8b5cf6' },
  cancelled: { label: 'Cancelada', color: '#ef4444' }
};

const fmt = (n) =>
  new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(n || 0);

export default function Appointments() {
  const { business } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);

  useEffect(() => {
    if (business?.id) loadAppointments();
  }, [business]);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const loadAppointments = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/appointments?businessId=${business.id}`);
      setAppointments(res.data);
    } catch (e) {
      console.error('Error al cargar citas:', e);
    } finally {
      setLoading(false);
    }
  };

  const filteredAppointments = useMemo(() => {
    const dateStr = selectedDate.toISOString().split('T')[0];
    return appointments.filter(apt => {
      const aptDate = new Date(apt.startTime).toISOString().split('T')[0];
      return aptDate === dateStr;
    });
  }, [appointments, selectedDate]);

  const handleStatusChange = async (appointmentId, newStatus) => {
    try {
      await api.patch(`/appointments/${appointmentId}/status`, { status: newStatus });
      loadAppointments();
    } catch (e) {
      console.error('Error al actualizar estado:', e);
    }
  };

  const handleCancel = async (appointmentId) => {
    if (!confirm('¿Cancelar esta cita?')) return;
    try {
      await api.patch(`/appointments/${appointmentId}/cancel`);
      loadAppointments();
    } catch (e) {
      console.error('Error al cancelar:', e);
    }
  };

  const formatTime = (dateStr) => {
    return new Date(dateStr).toLocaleTimeString('es-CO', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

  const getDisabledDates = () => {
    // Puedes agregar lógica para deshabilitar fechas sin citas
    return [];
  };

  return (
    <AdminLayout title="Citas" subtitle="Gestiona las citas de tus clientes">
      <style>{`
        @media (max-width: 768px) {
          .admin-appointments-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
      <div style={{
        display: 'grid',
        gridTemplateColumns: isMobile ? '1fr' : '300px 1fr',
        gap: 20,
        alignItems: 'start'
      }} className="admin-appointments-grid">
        {/* Calendario */}
        <div className="card">
          <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 12 }}>📅 Selecciona fecha</h3>
          <ResponsiveCalendar
            onDateSelect={setSelectedDate}
            selectedDate={selectedDate}
            disabledDates={getDisabledDates()}
            minDate={new Date()}
          />
        </div>

        {/* Citas del día */}
        <div className="card">
          <div className="card-header" style={{ marginBottom: 16 }}>
            <div>
              <div className="card-title">
                📋 Citas del {selectedDate.toLocaleDateString('es-CO', { weekday: 'long', month: 'long', day: 'numeric' })}
              </div>
              <div className="card-subtitle">{filteredAppointments.length} cita{filteredAppointments.length !== 1 ? 's' : ''}</div>
            </div>
          </div>

          <ResponsiveTable
            columns={[
              {
                key: 'client',
                label: 'Cliente',
                render: (v, row) => row.clientName || row.clientEmail || '—'
              },
              {
                key: 'time',
                label: 'Hora',
                render: (v, row) => formatTime(row.startTime)
              },
              {
                key: 'service',
                label: 'Servicio',
                render: (v, row) => row.Service?.name || '—'
              },
              {
                key: 'status',
                label: 'Estado',
                render: (v) => (
                  <span
                    style={{
                      background: STATUS_LABELS[v]?.color || '#999',
                      color: 'white',
                      padding: '4px 10px',
                      borderRadius: '999px',
                      fontSize: '11px',
                      fontWeight: 600
                    }}
                  >
                    {STATUS_LABELS[v]?.label || v}
                  </span>
                )
              }
            ]}
            data={filteredAppointments}
            actions={[
              {
                label: '✓ Confirmar',
                onClick: (apt) => handleStatusChange(apt.id, 'confirmed'),
                color: '#10b981'
              },
              {
                label: '▶ Atención',
                onClick: (apt) => handleStatusChange(apt.id, 'attention'),
                color: '#3b82f6'
              },
              {
                label: '✓ Completar',
                onClick: (apt) => handleStatusChange(apt.id, 'done'),
                color: '#8b5cf6'
              },
              {
                label: '✕ Cancelar',
                onClick: (apt) => handleCancel(apt.id),
                color: '#ef4444'
              }
            ]}
            loading={loading}
            emptyMessage="No hay citas para esta fecha"
          />
        </div>
      </div>
    </AdminLayout>
  );
}
