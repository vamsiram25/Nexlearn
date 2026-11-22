import { useQuery, useMutation } from '@tanstack/react-query';
import { certificatesApi } from '../services/api';
import { Certificate } from '../types';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { Award, Download, ExternalLink, GraduationCap } from 'lucide-react';

export default function Certificates() {
  const { data, isLoading } = useQuery({
    queryKey: ['my-certificates'],
    queryFn: () => certificatesApi.getMyCertificates(),
  });

  const downloadMutation = useMutation({
    mutationFn: async (cert: Certificate) => {
      const res = await certificatesApi.download(cert.id);
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.download = `Certificate-${cert.certificateNo}.pdf`;
      link.click();
      window.URL.revokeObjectURL(url);
    },
    onSuccess: () => toast.success('Certificate downloaded!'),
    onError: () => toast.error('Download failed'),
  });

  const certificates: Certificate[] = data?.data?.data ?? [];

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-1">My Certificates</h1>
        <p className="text-gray-500">Your earned achievements and completed courses</p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="card p-6 animate-pulse">
              <div className="h-24 bg-gray-200 rounded-xl mb-4" />
              <div className="h-4 bg-gray-200 rounded w-3/4 mb-2" />
              <div className="h-3 bg-gray-200 rounded w-1/2" />
            </div>
          ))}
        </div>
      ) : certificates.length === 0 ? (
        <div className="card p-16 text-center">
          <div className="w-20 h-20 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-5">
            <Award className="w-10 h-10 text-yellow-500" />
          </div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">No certificates yet</h3>
          <p className="text-gray-500 max-w-sm mx-auto">Complete a course to earn your first certificate!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {certificates.map((cert) => (
            <div key={cert.id} className="card overflow-hidden group hover:shadow-lg transition-shadow">
              {/* Certificate header */}
              <div className="bg-gradient-to-br from-yellow-400 to-orange-500 p-6 text-white relative">
                <Award className="w-10 h-10 mb-3 opacity-80" />
                <div className="text-xs font-medium opacity-75 mb-1">CERTIFICATE OF COMPLETION</div>
                <div className="font-bold text-lg leading-tight">{cert.course?.title}</div>
              </div>
              <div className="p-5">
                <div className="flex items-center gap-2 mb-3">
                  <GraduationCap className="w-4 h-4 text-gray-400" />
                  <span className="text-sm text-gray-600">By {cert.course?.instructor?.name}</span>
                </div>
                <div className="text-xs text-gray-400 font-mono bg-gray-50 rounded-lg px-3 py-2 mb-4">
                  {cert.certificateNo}
                </div>
                <div className="text-xs text-gray-500 mb-4">
                  Issued {format(new Date(cert.issuedAt), 'MMMM d, yyyy')}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => downloadMutation.mutate(cert)}
                    disabled={downloadMutation.isPending}
                    className="btn-primary flex-1 flex items-center justify-center gap-2 py-2 text-sm">
                    <Download className="w-4 h-4" />
                    {downloadMutation.isPending ? 'Downloading…' : 'Download PDF'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
