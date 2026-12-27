Pod::Spec.new do |s|
  s.name           = 'ThreadStats'
  s.version        = '1.0.0'
  s.summary        = 'CPU time and memory for the example app'
  s.license        = 'MIT'
  s.author         = 'react-native-sonner-toasts'
  s.homepage       = 'https://github.com/Ahm3tJ4f/react-native-sonner-toasts'
  s.platforms      = { :ios => '15.1' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.source_files = '**/*.swift'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
end
